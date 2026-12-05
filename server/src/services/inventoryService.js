import Product from '../models/Product.js';
import Batch from '../models/Batch.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { httpError } from '../utils/httpError.js';

// Atomically takes stock for a list of lines. If any line fails, earlier reservations are rolled back.
export async function reserveStock(lines, orderId, userId) {
  const reserved = [];
  try {
    for (const line of lines) {
      const res = await Product.updateOne(
        { _id: line.productId, isActive: true, stock: { $gte: line.qty } },
        { $inc: { stock: -line.qty } }
      );
      if (res.modifiedCount !== 1) {
        throw httpError(409, `${line.name} no longer has enough stock. Please update your cart.`);
      }
      reserved.push(line);
      await InventoryMovement.create({ product: line.productId, change: -line.qty, reason: 'reserve', order: orderId, by: userId });
    }
    return true;
  } catch (err) {
    await restoreStock(reserved, orderId, null, 'release');
    throw err;
  }
}

export async function restoreStock(lines, orderId, byUserId, reason = 'release') {
  for (const line of lines) {
    await Product.updateOne({ _id: line.productId }, { $inc: { stock: line.qty } });
    await InventoryMovement.create({ product: line.productId, change: line.qty, reason, order: orderId, by: byUserId });
  }
}

// Complete inventory stock report with batch details and financial metrics
export async function getInventoryReport({ search, category, lowStockOnly, page = 1, limit = 20 }) {
  const filter = {};
  if (search) {
    const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { slug: rx }, { composition: rx }, { hsnCode: rx }];
  }
  if (category && category !== 'all') {
    filter.category = category;
  }
  if (lowStockOnly) {
    filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort({ stock: 1, updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  // Fetch batches for returned products
  const productIds = products.map((p) => p._id);
  const batches = await Batch.find({ product: { $in: productIds } })
    .populate('supplier', 'name gstin phone')
    .sort({ expiryDate: 1 })
    .lean();

  const batchMap = new Map();
  for (const b of batches) {
    const pid = String(b.product);
    if (!batchMap.has(pid)) batchMap.set(pid, []);
    batchMap.get(pid).push(b);
  }

  const now = new Date();
  const ninetyDays = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const items = products.map((p) => {
    const pBatches = batchMap.get(String(p._id)) || [];
    const activeBatches = pBatches.filter((b) => b.quantity > 0);
    const earliestExpiry = activeBatches.length > 0 ? activeBatches[0].expiryDate : p.expiryDate;
    const isExpiringSoon = earliestExpiry && new Date(earliestExpiry) <= ninetyDays;
    const isExpired = earliestExpiry && new Date(earliestExpiry) < now;
    const isLowStock = p.stock <= (p.lowStockThreshold || 10);

    return {
      ...p,
      priceRupees: p.price,
      mrpRupees: p.mrp || p.price,
      batches: pBatches,
      activeBatchesCount: activeBatches.length,
      earliestExpiry,
      isExpiringSoon,
      isExpired,
      isLowStock,
    };
  });

  // Global inventory stats
  const [stockAgg, lowStockCount, expiringBatchesCount] = await Promise.all([
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalProducts: { $sum: 1 },
          totalUnits: { $sum: '$stock' },
          totalMrpValue: { $sum: { $multiply: ['$stock', { $ifNull: ['$mrp', '$price'] }] } },
        },
      },
    ]),
    Product.countDocuments({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } }),
    Batch.countDocuments({ quantity: { $gt: 0 }, expiryDate: { $lte: ninetyDays } }),
  ]);

  const stats = {
    totalProducts: stockAgg[0]?.totalProducts || 0,
    totalUnits: stockAgg[0]?.totalUnits || 0,
    totalMrpValue: Math.round((stockAgg[0]?.totalMrpValue || 0) * 100) / 100,
    lowStockCount,
    expiringBatchesCount,
  };

  return {
    items,
    stats,
    page: Number(page),
    limit: Number(limit),
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

// Low stock items only
export async function getLowStockProducts({ page = 1, limit = 20 }) {
  return getInventoryReport({ lowStockOnly: true, page, limit });
}

// Expiring batches report
export async function getExpiringBatchesList({ days = 90, page = 1, limit = 20 }) {
  const targetDate = new Date(Date.now() + Number(days) * 24 * 60 * 60 * 1000);
  const filter = { quantity: { $gt: 0 }, expiryDate: { $lte: targetDate } };

  const [items, total] = await Promise.all([
    Batch.find(filter)
      .populate('product', 'name slug brand category stock lowStockThreshold')
      .populate('supplier', 'name gstin phone')
      .sort({ expiryDate: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Batch.countDocuments(filter),
  ]);

  return {
    items,
    total,
    page: Number(page),
    limit: Number(limit),
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

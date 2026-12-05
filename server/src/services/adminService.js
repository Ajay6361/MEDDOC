import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Prescription from '../models/Prescription.js';
import ContactMessage from '../models/ContactMessage.js';
import Payment from '../models/Payment.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { httpError } from '../utils/httpError.js';
import { toPaise } from '../utils/money.js';

const PAID_STATES = ['paid', 'refund_initiated', 'refunded'];

export async function dashboardStats() {
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const since14 = new Date(Date.now() - 14 * 24 * 3600 * 1000);

  const [revenue, ordersByStatus, todayOrders, customers, activeProducts, lowStock, pendingRx, openContacts, recentOrders, daily] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: { $in: PAID_STATES } } },
      { $group: { _id: null, gross: { $sum: '$totalPaise' }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.countDocuments({ createdAt: { $gte: startOfToday } }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isActive: true }),
    Product.find({ isActive: true, $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).select('name brand stock lowStockThreshold').sort({ stock: 1 }).limit(20).lean(),
    Prescription.countDocuments({ status: 'pending' }),
    ContactMessage.countDocuments({ status: 'open' }),
    Order.find().sort({ createdAt: -1 }).limit(8).select('orderNumber totalPaise status paymentStatus createdAt').lean(),
    Order.aggregate([
      { $match: { paymentStatus: { $in: PAID_STATES }, createdAt: { $gte: since14 } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenue: { $sum: '$totalPaise' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return {
    revenuePaise: revenue[0]?.gross ?? 0,
    paidOrders: revenue[0]?.count ?? 0,
    ordersByStatus: Object.fromEntries(ordersByStatus.map((o) => [o._id, o.count])),
    todayOrders,
    customers,
    activeProducts,
    lowStock,
    pendingPrescriptions: pendingRx,
    openContacts,
    recentOrders,
    dailyRevenue: daily.map((d) => ({ date: d._id, revenuePaise: d.revenue, orders: d.orders })),
  };
}

export async function salesReport(from, to) {
  const match = { paymentStatus: { $in: PAID_STATES } };
  if (from || to) {
    match.createdAt = {};
    if (from) match.createdAt.$gte = from;
    if (to) match.createdAt.$lte = to;
  }
  const [byDay, topProducts, totals] = await Promise.all([
    Order.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, revenuePaise: { $sum: '$totalPaise' }, orders: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      { $group: { _id: '$items.slug', name: { $first: '$items.name' }, qty: { $sum: '$items.qty' }, revenuePaise: { $sum: '$items.lineTotalPaise' } } },
      { $sort: { revenuePaise: -1 } },
      { $limit: 10 },
    ]),
    Order.aggregate([
      { $match: match },
      { $group: { _id: null, revenuePaise: { $sum: '$totalPaise' }, discountPaise: { $sum: '$discountPaise' }, orders: { $sum: 1 } } },
    ]),
  ]);
  return {
    totals: totals[0] ? { revenuePaise: totals[0].revenuePaise, discountPaise: totals[0].discountPaise, orders: totals[0].orders } : { revenuePaise: 0, discountPaise: 0, orders: 0 },
    byDay: byDay.map((d) => ({ date: d._id, revenuePaise: d.revenuePaise, orders: d.orders })),
    topProducts: topProducts.map((p) => ({ slug: p._id, name: p.name, qty: p.qty, revenuePaise: p.revenuePaise })),
  };
}

export async function paymentsList({ page, limit }) {
  const [items, total] = await Promise.all([
    Order.find({ paymentStatus: { $ne: 'pending' } })
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('orderNumber totalPaise paymentStatus status razorpayOrderId razorpayPaymentId refunds createdAt')
      .lean(),
    Order.countDocuments({ paymentStatus: { $ne: 'pending' } }),
  ]);
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function listCustomers({ search, page, limit }) {
  const filter = { role: 'customer' };
  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).select('name email phone isActive createdAt role').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  const counts = await Order.aggregate([
    { $match: { user: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$user', orders: { $sum: 1 }, spentPaise: { $sum: { $cond: [{ $in: ['$paymentStatus', PAID_STATES] }, '$totalPaise', 0] } } } },
  ]);
  const byUser = new Map(counts.map((c) => [String(c._id), c]));
  return {
    items: users.map((u) => ({ ...u, orders: byUser.get(String(u._id))?.orders ?? 0, spentPaise: byUser.get(String(u._id))?.spentPaise ?? 0 })),
    total, page, totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function setCustomerActive(id, isActive) {
  const user = await User.findById(id);
  if (!user) throw httpError(404, 'Customer not found');
  if (user.role !== 'customer') throw httpError(409, 'Staff accounts cannot be changed here');
  user.isActive = isActive;
  await user.save();
  return user.toSafeJSON();
}

export async function listStockMovements(productId) {
  return InventoryMovement.find({ product: productId }).sort({ createdAt: -1 }).limit(50).lean();
}

export { toPaise, Payment };

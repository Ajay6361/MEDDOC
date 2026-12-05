import Product from '../models/Product.js';
import InventoryMovement from '../models/InventoryMovement.js';
import Batch from '../models/Batch.js';
import Order from '../models/Order.js';
import { httpError } from '../utils/httpError.js';
import { toPaise } from '../utils/money.js';

const toDoc = (p) => ({ ...p, priceRupees: p.price });

export async function listAdminProducts({ search, page, limit, lowStockOnly }) {
  const filter = {};
  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { slug: rx }];
  }
  if (lowStockOnly) filter.$expr = { $lte: ['$stock', '$lowStockThreshold'] };
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  return { items: items.map(toDoc), total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export async function createProduct(data) {
  const exists = await Product.exists({ slug: data.slug });
  if (exists) throw httpError(409, 'A product with this slug already exists');
  return Product.create(data);
}

export async function updateProduct(id, data) {
  const product = await Product.findById(id);
  if (!product) throw httpError(404, 'Product not found');
  if (data.slug && data.slug !== product.slug && (await Product.exists({ slug: data.slug }))) {
    throw httpError(409, 'A product with this slug already exists');
  }
  // Stock is never changed here. Use the stock adjustment endpoint so every change is logged.
  const { stock, ...rest } = data;
  Object.assign(product, rest);
  await product.save();
  return product;
}

export async function archiveProduct(id) {
  const product = await Product.findByIdAndUpdate(id, { isActive: false }, { new: true });
  if (!product) throw httpError(404, 'Product not found');
  return product;
}

export async function adjustStock(id, change, note, actorId) {
  const current = await Product.findById(id).lean();
  if (!current) throw httpError(404, 'Product not found');
  if (current.stock + change < 0) throw httpError(409, `Stock cannot go below zero (current: ${current.stock})`);
  // Conditional update guards against two adjustments racing each other.
  const res = await Product.updateOne({ _id: id, stock: current.stock }, { $inc: { stock: change } });
  if (res.modifiedCount !== 1) throw httpError(409, 'Stock changed while you were editing. Please try again.');
  await InventoryMovement.create({ product: id, change, reason: 'manual_adjust', by: actorId, note });
  return Product.findById(id).lean();
}

export async function listProductBatches(productId) {
  return Batch.find({ product: productId }).sort({ expiryDate: 1 }).lean();
}

// Removes unwanted stock (expired, damaged, returned). Logged, and never takes a count below zero.
export async function writeOffStock(productId, { batchId, quantity, reason, note }, actorId) {
  const product = await Product.findById(productId).lean();
  if (!product) throw httpError(404, 'Product not found');

  let batchNumber = null;
  if (batchId) {
    const batch = await Batch.findOne({ _id: batchId, product: productId }).lean();
    if (!batch) throw httpError(404, 'Batch not found for this product');
    batchNumber = batch.batchNumber;
    const res = await Batch.updateOne({ _id: batchId, quantity: { $gte: quantity } }, { $inc: { quantity: -quantity } });
    if (res.modifiedCount !== 1) throw httpError(409, `Only ${batch.quantity} left in batch ${batch.batchNumber}`);
  }

  const prodRes = await Product.updateOne({ _id: productId, stock: { $gte: quantity } }, { $inc: { stock: -quantity } });
  if (prodRes.modifiedCount !== 1) {
    // Undo the batch change so the two counts stay in step.
    if (batchId) await Batch.updateOne({ _id: batchId }, { $inc: { quantity } });
    throw httpError(409, `Only ${product.stock} unit(s) left in stock`);
  }

  const parts = [reason];
  if (batchNumber) parts.push(`batch ${batchNumber}`);
  if (note) parts.push(note);
  await InventoryMovement.create({
    product: productId,
    change: -quantity,
    reason: 'write_off',
    by: actorId,
    note: parts.join(' · ').slice(0, 200),
  });
  return Product.findById(productId).lean();
}

// Deletes a product and its batches. Refused if any past order contains it, so order history stays intact.
export async function deleteProductPermanently(productId) {
  const product = await Product.findById(productId);
  if (!product) throw httpError(404, 'Product not found');
  const inOrders = await Order.exists({ 'items.product': product._id });
  if (inOrders) throw httpError(409, 'This product appears in past orders, so it cannot be deleted. Use Archive to hide it from customers.');
  const batches = await Batch.find({ product: product._id }).select('quantity').lean();
  await Batch.deleteMany({ product: product._id });
  await Product.deleteOne({ _id: product._id });
  return {
    name: product.name,
    batchesRemoved: batches.length,
    unitsRemoved: batches.reduce((n, b) => n + (b.quantity || 0), 0),
  };
}

export { toPaise };

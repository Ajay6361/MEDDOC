import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { httpError } from '../utils/httpError.js';
import { toPaise } from '../utils/money.js';
import { computeTotals } from './pricingService.js';

export const MAX_QTY_PER_ITEM = 10;

async function findOrCreateCart(userId) {
  return Cart.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId, items: [] } },
    { upsert: true, new: true }
  );
}

// Builds the cart view from live product data. Prices here are always read from the database.
export async function buildCart(userId) {
  const cart = await findOrCreateCart(userId);
  const products = await Product.find({ _id: { $in: cart.items.map((i) => i.product) } }).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines = cart.items
    .map((item) => {
      const p = byId.get(String(item.product));
      if (!p || !p.isActive) return { productId: String(item.product), removed: true };
      const issues = [];
      if (p.stock === 0) issues.push('out_of_stock');
      else if (item.qty > p.stock) issues.push('insufficient_stock');
      return {
        productId: String(p._id),
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        requiresPrescription: p.requiresPrescription,
        unitPricePaise: toPaise(p.price),
        mrpPaise: toPaise(p.mrp ?? p.price),
        qty: item.qty,
        maxQty: Math.min(MAX_QTY_PER_ITEM, p.stock),
        stock: p.stock,
        issues,
        lineTotalPaise: toPaise(p.price) * item.qty,
      };
    });

  const available = lines.filter((l) => !l.removed && l.issues.length === 0);
  return {
    lines,
    summary: computeTotals(available),
    hasPrescriptionItems: available.some((l) => l.requiresPrescription),
    canCheckout: lines.length > 0 && lines.every((l) => !l.removed && l.issues.length === 0),
  };
}

export async function addItem(userId, productId, qty) {
  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) throw httpError(404, 'This product is not available');
  if (product.stock === 0) throw httpError(409, 'This product is out of stock');

  const cart = await findOrCreateCart(userId);
  const existing = cart.items.find((i) => String(i.product) === String(productId));
  const newQty = (existing?.qty || 0) + qty;
  if (newQty > MAX_QTY_PER_ITEM) throw httpError(400, `You can order up to ${MAX_QTY_PER_ITEM} of each item`);
  if (newQty > product.stock) throw httpError(409, `Only ${product.stock} left in stock`);

  if (existing) existing.qty = newQty;
  else cart.items.push({ product: productId, qty: newQty });
  await cart.save();
  return buildCart(userId);
}

export async function updateItem(userId, productId, qty) {
  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) throw httpError(404, 'This product is not available');
  if (qty > product.stock) throw httpError(409, `Only ${product.stock} left in stock`);

  const cart = await findOrCreateCart(userId);
  const item = cart.items.find((i) => String(i.product) === String(productId));
  if (!item) throw httpError(404, 'Item is not in your cart');
  item.qty = qty;
  await cart.save();
  return buildCart(userId);
}

export async function removeItem(userId, productId) {
  const cart = await findOrCreateCart(userId);
  cart.items = cart.items.filter((i) => String(i.product) !== String(productId));
  await cart.save();
  return buildCart(userId);
}

export async function clearCart(userId) {
  await Cart.updateOne({ user: userId }, { $set: { items: [] } });
}

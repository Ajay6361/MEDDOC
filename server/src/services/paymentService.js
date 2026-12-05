import crypto from 'node:crypto';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Cart from '../models/Cart.js';
import { getRazorpay } from '../config/razorpay.js';
import { restoreStock } from './inventoryService.js';
import { httpError } from '../utils/httpError.js';

const hmacHex = (secret, data) => crypto.createHmac('sha256', secret).update(data).digest('hex');

function safeEqualHex(a, b) {
  const x = Buffer.from(String(a), 'utf8');
  const y = Buffer.from(String(b), 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Checkout callback signature: HMAC-SHA256 of "order_id|payment_id" with the key secret.
export function verifyCheckoutSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const expected = hmacHex(process.env.RAZORPAY_KEY_SECRET, `${razorpay_order_id}|${razorpay_payment_id}`);
  return safeEqualHex(expected, razorpay_signature);
}

// Webhook signature: HMAC-SHA256 of the raw request body with the webhook secret.
export function verifyWebhookSignature(rawBody, signature) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !signature) return false;
  return safeEqualHex(hmacHex(process.env.RAZORPAY_WEBHOOK_SECRET, rawBody), signature);
}

export async function createRazorpayOrder(order) {
  const rp = getRazorpay();
  return rp.orders.create({
    amount: order.totalPaise,
    currency: 'INR',
    receipt: order.orderNumber,
    notes: { orderId: String(order._id) },
  });
}

// Marks an order paid exactly once. Duplicate callbacks and webhooks fall through harmlessly.
export async function markPaid(order, { paymentId, amountPaise, method, source }) {
  if (amountPaise !== order.totalPaise) {
    throw httpError(400, 'Payment amount does not match the order total');
  }
  try {
    await Payment.create({
      razorpayPaymentId: paymentId,
      razorpayOrderId: order.razorpayOrderId,
      order: order._id,
      amountPaise,
      status: 'captured',
      method,
      source,
    });
  } catch (err) {
    if (err.code === 11000) return { alreadyProcessed: true, order: await Order.findById(order._id) };
    throw err;
  }

  if (order.status === 'cancelled') {
    // Stock was already released, so this payment needs a manual refund.
    await Order.updateOne(
      { _id: order._id, paymentStatus: { $ne: 'paid' } },
      { $set: { paymentStatus: 'paid', razorpayPaymentId: paymentId }, $push: { statusHistory: { status: 'paid_after_cancel', by: source } } }
    );
    return { alreadyProcessed: false, order: await Order.findById(order._id) };
  }

  const res = await Order.updateOne(
    { _id: order._id, paymentStatus: { $ne: 'paid' } },
    {
      $set: { paymentStatus: 'paid', status: 'placed', razorpayPaymentId: paymentId },
      $push: { statusHistory: { status: 'placed', by: source } },
    }
  );
  if (res.modifiedCount === 1) {
    await Cart.updateOne({ user: order.user }, { $set: { items: [] } });
  }
  return { alreadyProcessed: res.modifiedCount === 0, order: await Order.findById(order._id) };
}

// Releases reserved stock for an order that will not be paid.
export async function releaseOrder(order, reason, byUserId = null) {
  if (order.reservedStock) {
    const lines = order.items.map((i) => ({ productId: String(i.product), qty: i.qty }));
    await restoreStock(lines, order._id, byUserId, 'release');
  }
  await Order.updateOne(
    { _id: order._id, status: { $in: ['pending_payment', 'placed', 'packed'] } },
    {
      $set: { status: 'cancelled', reservedStock: false },
      $push: { statusHistory: { status: 'cancelled', by: reason } },
    }
  );
}

export async function handleWebhookEvent(event) {
  const type = event.event;
  if (type === 'payment.captured') {
    const p = event.payload.payment.entity;
    const order = await Order.findOne({ razorpayOrderId: p.order_id });
    if (!order) return;
    await markPaid(order, { paymentId: p.id, amountPaise: p.amount, method: p.method, source: 'webhook' });
  } else if (type === 'payment.failed') {
    const p = event.payload.payment.entity;
    const order = await Order.findOne({ razorpayOrderId: p.order_id });
    if (!order || order.paymentStatus === 'paid') return;
    await Payment.updateOne(
      { razorpayPaymentId: p.id },
      { $setOnInsert: { razorpayPaymentId: p.id, razorpayOrderId: p.order_id, order: order._id, amountPaise: p.amount, status: 'failed', method: p.method, source: 'webhook' } },
      { upsert: true }
    );
    await Order.updateOne({ _id: order._id }, { $set: { paymentStatus: 'failed' } });
    if (order.status === 'pending_payment') await releaseOrder(order, 'payment_failed');
  } else if (type === 'refund.processed') {
    const r = event.payload.refund.entity;
    const order = await Order.findOne({ razorpayPaymentId: r.payment_id });
    if (!order) return;
    await Order.updateOne(
      { _id: order._id, 'refunds.razorpayRefundId': r.id },
      { $set: { 'refunds.$.status': 'processed' } }
    );
    const refundedPaise = order.refunds.reduce((sum, x) => sum + (x.amountPaise || 0), 0);
    if (refundedPaise >= order.totalPaise) {
      await Order.updateOne({ _id: order._id }, { $set: { paymentStatus: 'refunded' } });
    }
  }
}

export async function initiateRefund(order, amountPaise, byUserId) {
  if (order.paymentStatus !== 'paid' && order.paymentStatus !== 'refund_initiated') {
    throw httpError(409, 'Only paid orders can be refunded');
  }
  if (!order.razorpayPaymentId) throw httpError(409, 'No payment reference found for this order');
  const already = order.refunds.reduce((s, r) => s + (r.amountPaise || 0), 0);
  const amount = amountPaise ?? order.totalPaise - already;
  if (amount <= 0 || already + amount > order.totalPaise) throw httpError(400, 'Refund amount is more than the remaining balance');

  const rp = getRazorpay();
  const refund = await rp.payments.refund(order.razorpayPaymentId, { amount, speed: 'normal', notes: { orderId: String(order._id), by: String(byUserId) } });
  await Order.updateOne(
    { _id: order._id },
    {
      $set: { paymentStatus: 'refund_initiated' },
      $push: { refunds: { razorpayRefundId: refund.id, amountPaise: amount, status: refund.status } },
    }
  );
  return refund;
}

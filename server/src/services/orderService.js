import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Prescription from '../models/Prescription.js';
import { buildCart } from './cartService.js';
import { computeTotals } from './pricingService.js';
import { reserveStock, restoreStock } from './inventoryService.js';
import { createRazorpayOrder, verifyCheckoutSignature, markPaid, releaseOrder, initiateRefund } from './paymentService.js';
import { getRazorpay } from '../config/razorpay.js';
import { httpError } from '../utils/httpError.js';

const STALE_PENDING_MS = 30 * 60 * 1000;

const newOrderNumber = () =>
  `MD${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

// Only fields the customer should see. Internal Razorpay details stay server-side.
export function publicOrder(order) {
  const o = order.toObject ? order.toObject() : order;
  return {
    id: o._id,
    orderNumber: o.orderNumber,
    items: o.items.map((i) => ({ name: i.name, brand: i.brand, slug: i.slug, qty: i.qty, unitPricePaise: i.unitPricePaise, lineTotalPaise: i.lineTotalPaise })),
    address: o.address,
    subtotalPaise: o.subtotalPaise,
    discountPaise: o.discountPaise,
    deliveryFeePaise: o.deliveryFeePaise,
    totalPaise: o.totalPaise,
    status: o.status,
    paymentStatus: o.paymentStatus,
    requiresPrescription: o.requiresPrescription,
    statusHistory: (o.statusHistory || []).map((h) => ({ status: h.status, at: h.at })),
    createdAt: o.createdAt,
  };
}

async function cancelStalePendingOrders(userId) {
  const stale = await Order.find({
    user: userId,
    status: 'pending_payment',
    createdAt: { $lt: new Date(Date.now() - STALE_PENDING_MS) },
  });
  for (const order of stale) await releaseOrder(order, 'payment_timeout');
}

export async function createOrder(user, { addressId, prescriptionId }) {
  await cancelStalePendingOrders(user._id);

  const address = user.addresses.id(addressId);
  if (!address) throw httpError(400, 'Choose a valid delivery address');

  const cart = await buildCart(user._id);
  if (cart.lines.length === 0) throw httpError(400, 'Your cart is empty');
  if (!cart.canCheckout) {
    const problems = cart.lines
      .filter((l) => l.removed || l.issues.length)
      .map((l) => ({ field: l.name || 'item', message: l.removed ? 'No longer available' : l.issues.includes('out_of_stock') ? 'Out of stock' : `Only ${l.stock} left` }));
    throw httpError(409, 'Some items in your cart need attention', problems);
  }

  const lines = cart.lines.map((l) => ({
    productId: l.productId, name: l.name, brand: l.brand, slug: l.slug,
    requiresPrescription: l.requiresPrescription, unitPricePaise: l.unitPricePaise,
    mrpPaise: l.mrpPaise, qty: l.qty,
  }));
  const totals = computeTotals(lines);

  // Each order with prescription medicines needs its own prescription, uploaded for that order.
  // A prescription that is already attached to an order is refused, even if it belongs to this customer.
  // Set RX_APPROVAL_BEFORE_ORDER=true to require pharmacist approval before the order can be placed.
  const needsRx = lines.some((l) => l.requiresPrescription);
  const approvalBeforeOrder = process.env.RX_APPROVAL_BEFORE_ORDER === 'true';
  let prescription = null;
  if (needsRx) {
    if (!prescriptionId) throw httpError(400, 'Upload a prescription for this order before paying');
    prescription = await Prescription.findOne({ _id: prescriptionId, user: user._id });
    if (!prescription) throw httpError(400, 'Prescription not found. Please upload it again.');
    if (prescription.attachedOrder) throw httpError(409, 'This prescription was already used for another order. Please upload a new prescription.');
    if (prescription.status === 'rejected') throw httpError(409, 'This prescription was rejected. Please upload a valid one.');
    if (approvalBeforeOrder && prescription.status !== 'approved') {
      throw httpError(409, 'Your prescription is still being reviewed by a pharmacist.');
    }
  }

  // Fails before any stock is touched if payments are not configured.
  getRazorpay();

  const orderId = new mongoose.Types.ObjectId();
  await reserveStock(lines, orderId, user._id);

  let claimed = false;
  try {
    if (prescription) {
      // Attach the prescription in one atomic step. If another order got it first, this matches nothing.
      const claim = await Prescription.findOneAndUpdate(
        { _id: prescription._id, user: user._id, attachedOrder: { $exists: false }, status: { $ne: 'rejected' } },
        { $set: { attachedOrder: orderId, attachedAt: new Date() } },
        { new: true }
      );
      if (!claim) throw httpError(409, 'This prescription was already used for another order. Please upload a new prescription.');
      claimed = true;
    }

    const order = await Order.create({
      _id: orderId,
      orderNumber: newOrderNumber(),
      user: user._id,
      items: lines.map((l) => ({
        product: l.productId, name: l.name, brand: l.brand, slug: l.slug,
        requiresPrescription: l.requiresPrescription, unitPricePaise: l.unitPricePaise,
        mrpPaise: l.mrpPaise, qty: l.qty, lineTotalPaise: l.unitPricePaise * l.qty,
      })),
      address: {
        fullName: address.fullName, phone: address.phone, line1: address.line1, line2: address.line2,
        city: address.city, state: address.state, postalCode: address.postalCode,
      },
      ...totals,
      requiresPrescription: needsRx,
      prescription: prescription?._id,
      reservedStock: true,
      statusHistory: [{ status: 'pending_payment', by: 'customer' }],
    });

    const rpOrder = await createRazorpayOrder(order);
    order.razorpayOrderId = rpOrder.id;
    await order.save();

    return {
      order: publicOrder(order),
      payment: {
        keyId: process.env.RAZORPAY_KEY_ID,
        razorpayOrderId: rpOrder.id,
        amountPaise: order.totalPaise,
        currency: 'INR',
      },
    };
  } catch (err) {
    if (claimed) {
      // The order was not created, so release the prescription for a retry.
      await Prescription.updateOne(
        { _id: prescription._id, attachedOrder: orderId },
        { $unset: { attachedOrder: 1, attachedAt: 1 } }
      ).catch(() => {});
    }
    await restoreStock(lines, orderId, user._id, 'release');
    await Order.deleteOne({ _id: orderId }).catch(() => {});
    throw err;
  }
}

// Called after Razorpay Checkout reports success. The amount and signature are checked on the server.
export async function confirmPayment(user, orderId, body) {
  const order = await Order.findOne({ _id: orderId, user: user._id });
  if (!order) throw httpError(404, 'Order not found');
  if (order.paymentStatus === 'paid') return { status: 'paid', order: publicOrder(order) };
  if (order.razorpayOrderId !== body.razorpay_order_id) throw httpError(400, 'Payment does not belong to this order');
  if (!verifyCheckoutSignature(body)) throw httpError(400, 'Payment verification failed');

  const payment = await getRazorpay().payments.fetch(body.razorpay_payment_id);
  if (payment.order_id !== order.razorpayOrderId) throw httpError(400, 'Payment does not belong to this order');
  if (payment.status !== 'captured') {
    return { status: 'pending', order: publicOrder(order), message: 'Your payment is being processed. We will update your order shortly.' };
  }

  const result = await markPaid(order, {
    paymentId: payment.id, amountPaise: payment.amount, method: payment.method, source: 'callback',
  });
  return { status: 'paid', order: publicOrder(result.order) };
}

export async function listOrdersForUser(userId) {
  const orders = await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(50);
  return orders.map(publicOrder);
}

export async function getOrderForUser(userId, orderId) {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order) throw httpError(404, 'Order not found');
  return publicOrder(order);
}

// Customers can cancel only before packing. Paid orders are then refunded by the pharmacy team.
export async function cancelOrderByCustomer(user, orderId) {
  const order = await Order.findOne({ _id: orderId, user: user._id });
  if (!order) throw httpError(404, 'Order not found');
  if (!['pending_payment', 'placed'].includes(order.status)) {
    throw httpError(409, 'This order has already been packed and can no longer be cancelled online');
  }
  await releaseOrder(order, 'customer_cancel', user._id);
  return publicOrder(await Order.findById(order._id));
}

const TRANSITIONS = {
  pending_payment: ['cancelled'],
  placed: ['packed', 'cancelled'],
  packed: ['dispatched', 'cancelled'],
  dispatched: ['delivered'],
  delivered: [],
  cancelled: [],
};

// Staff status changes. Rules here are enforced on the server, not just in the UI.
export async function updateOrderStatus(staff, orderId, nextStatus, note) {
  const order = await Order.findById(orderId);
  if (!order) throw httpError(404, 'Order not found');
  if (!TRANSITIONS[order.status].includes(nextStatus)) {
    throw httpError(409, `An order cannot move from ${order.status} to ${nextStatus}`);
  }

  if (nextStatus === 'dispatched') {
    if (order.paymentStatus !== 'paid') throw httpError(409, 'Payment must be verified before dispatch');
    if (order.requiresPrescription) {
      const rx = await Prescription.findById(order.prescription);
      if (!rx || rx.status !== 'approved') {
        throw httpError(409, 'Prescription items cannot be dispatched until the prescription is approved');
      }
    }
  }

  if (nextStatus === 'cancelled') {
    await releaseOrder(order, `staff_cancel:${staff.role}`, staff._id);
  } else {
    const res = await Order.updateOne(
      { _id: order._id, status: order.status },
      { $set: { status: nextStatus }, $push: { statusHistory: { status: nextStatus, by: `staff:${staff.role}`, at: new Date() } } }
    );
    if (res.modifiedCount !== 1) throw httpError(409, 'This order was updated by someone else. Please refresh.');
  }
  if (note) await Order.updateOne({ _id: order._id }, { $push: { statusHistory: { status: `note:${nextStatus}`, by: note.slice(0, 200) } } });
  return publicOrder(await Order.findById(order._id));
}

export async function refundOrder(staff, orderId, amountPaise) {
  const order = await Order.findById(orderId);
  if (!order) throw httpError(404, 'Order not found');
  await initiateRefund(order, amountPaise, staff._id);
  return publicOrder(await Order.findById(order._id));
}
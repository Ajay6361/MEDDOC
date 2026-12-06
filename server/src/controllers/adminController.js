import Order from '../models/Order.js';
import Prescription from '../models/Prescription.js';
import ContactMessage from '../models/ContactMessage.js';
import AuditLog from '../models/AuditLog.js';
import Category from '../models/Category.js';
import * as admin from '../services/adminService.js';
import * as productAdmin from '../services/productAdminService.js';
import * as categoryService from '../services/categoryService.js';
import * as orderService from '../services/orderService.js';
import * as paymentService from '../services/paymentService.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit } from '../utils/audit.js';

const pageParams = (q, max = 50) => ({
  page: Math.max(1, Number(q.page) || 1),
  limit: Math.min(max, Math.max(1, Number(q.limit) || 20)),
});
const cleanSearch = (s) => String(s || '').trim().slice(0, 80);

// ---- Dashboard and reports ----
export const dashboard = asyncHandler(async (req, res) => res.json(await admin.dashboardStats()));

export const salesReport = asyncHandler(async (req, res) => {
  const from = req.query.from ? new Date(req.query.from) : undefined;
  const to = req.query.to ? new Date(req.query.to) : undefined;
  if ((from && isNaN(from)) || (to && isNaN(to))) throw httpError(400, 'Invalid date');
  res.json(await admin.salesReport(from, to));
});

// ---- Orders ----
export const listOrders = asyncHandler(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status);
  if (req.query.paymentStatus) filter.paymentStatus = String(req.query.paymentStatus);
  if (req.query.search) {
    filter.orderNumber = new RegExp(cleanSearch(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  }
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('user', 'name email phone').lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email phone')
    .populate('prescription', 'originalName mimeType status reviewNote reviewedAt createdAt attachedAt')
    .lean();
  if (!order) throw httpError(404, 'Order not found');
  res.json({ order });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.user, req.params.id, req.body.status, req.body.note);
  await audit(req, 'order.status', req.params.id, { status: req.body.status });
  res.json({ order });
});

export const refundOrder = asyncHandler(async (req, res) => {
  const order = await orderService.refundOrder(req.user, req.params.id, req.body.amountPaise);
  await audit(req, 'order.refund', req.params.id, { amountPaise: req.body.amountPaise ?? 'full' });
  res.json({ order });
});

// ---- Payments ----
export const listPayments = asyncHandler(async (req, res) => {
  res.json(await admin.paymentsList(pageParams(req.query)));
});

// ---- Prescriptions ----
export const listPrescriptions = asyncHandler(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = {};
  if (['pending', 'approved', 'rejected'].includes(req.query.status)) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Prescription.find(filter).sort({ createdAt: 1 }).skip((page - 1) * limit).limit(limit).populate('user', 'name email').lean(),
    Prescription.countDocuments(filter),
  ]);
  res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

export const reviewPrescription = asyncHandler(async (req, res) => {
  const { status, reviewNote } = req.body;
  const rx = await Prescription.findOneAndUpdate(
    { _id: req.params.id, status: 'pending' },
    { $set: { status, reviewNote, reviewedBy: req.user._id, reviewedAt: new Date() } },
    { new: true }
  );
  if (!rx) throw httpError(409, 'This prescription has already been reviewed or does not exist');
  await audit(req, `prescription.${status}`, req.params.id, { reviewNote });
  res.json({ prescription: rx });
});

// ---- Products and inventory ----
export const listProducts = asyncHandler(async (req, res) => {
  res.json(await productAdmin.listAdminProducts({
    ...pageParams(req.query),
    search: cleanSearch(req.query.search),
    lowStockOnly: req.query.lowStock === '1',
  }));
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productAdmin.createProduct(req.body);
  await audit(req, 'product.create', product._id, { slug: product.slug });
  res.status(201).json({ product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productAdmin.updateProduct(req.params.id, req.body);
  await audit(req, 'product.update', req.params.id);
  res.json({ product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const result = await productAdmin.deleteProductPermanently(req.params.id);
  await audit(req, 'product.delete', req.params.id, result);
  res.json(result);
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const product = await productAdmin.archiveProduct(req.params.id);
  await audit(req, 'product.archive', req.params.id);
  res.json({ product });
});

export const adjustStock = asyncHandler(async (req, res) => {
  const product = await productAdmin.adjustStock(req.params.id, req.body.change, req.body.note, req.user._id);
  await audit(req, 'inventory.adjust', req.params.id, { change: req.body.change, note: req.body.note });
  res.json({ product });
});

export const listBatches = asyncHandler(async (req, res) => {
  res.json({ batches: await productAdmin.listProductBatches(req.params.id) });
});

export const writeOff = asyncHandler(async (req, res) => {
  const product = await productAdmin.writeOffStock(req.params.id, req.body, req.user._id);
  await audit(req, 'inventory.write_off', req.params.id, { quantity: req.body.quantity, reason: req.body.reason, batchId: req.body.batchId });
  res.json({ product });
});

export const stockMovements = asyncHandler(async (req, res) => {
  res.json({ movements: await admin.listStockMovements(req.params.id) });
});

// ---- Categories ----
export const listCategories = asyncHandler(async (req, res) => {
  res.json({ categories: await categoryService.listCategoriesAdmin() });
});

export const createCategory = asyncHandler(async (req, res) => {
  const cat = await categoryService.createCategory(req.body);
  await audit(req, 'category.create', cat._id, { slug: cat.slug });
  res.status(201).json({ category: cat });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const cat = await categoryService.updateCategory(req.params.id, req.body);
  await audit(req, 'category.update', req.params.id);
  res.json({ category: cat });
});

// ---- Customers ----
export const listCustomers = asyncHandler(async (req, res) => {
  res.json(await admin.listCustomers({ search: cleanSearch(req.query.search), ...pageParams(req.query) }));
});

export const setCustomerActive = asyncHandler(async (req, res) => {
  const customer = await admin.setCustomerActive(req.params.id, Boolean(req.body.isActive));
  await audit(req, req.body.isActive ? 'customer.enable' : 'customer.disable', req.params.id);
  res.json({ customer });
});

// ---- Contact messages ----
export const listContacts = asyncHandler(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const filter = req.query.status === 'closed' ? { status: 'closed' } : { status: 'open' };
  const [items, total] = await Promise.all([
    ContactMessage.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ContactMessage.countDocuments(filter),
  ]);
  res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});

export const closeContact = asyncHandler(async (req, res) => {
  const msg = await ContactMessage.findByIdAndUpdate(req.params.id, { status: 'closed' }, { new: true });
  if (!msg) throw httpError(404, 'Message not found');
  res.json({ message: msg });
});

// ---- Audit log ----
export const listAudit = asyncHandler(async (req, res) => {
  const { page, limit } = pageParams(req.query);
  const [items, total] = await Promise.all([
    AuditLog.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('actor', 'name email').lean(),
    AuditLog.countDocuments(),
  ]);
  res.json({ items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
});
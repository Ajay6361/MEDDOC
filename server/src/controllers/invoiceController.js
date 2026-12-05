import fsSync from 'node:fs';
import path from 'node:path';
import SupplierInvoice from '../models/SupplierInvoice.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const uploadDir = () => path.resolve(process.env.PRIVATE_UPLOAD_DIR || './private-uploads');

export const listInvoices = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};

  if (req.query.status) {
    filter.status = req.query.status;
  } else {
    // Default show imported invoices in history
    filter.status = 'imported';
  }

  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ invoiceNumber: rx }, { 'supplier.name': rx }, { 'supplier.gstin': rx }];
  }

  if (req.query.from || req.query.to) {
    filter.importedAt = {};
    if (req.query.from) filter.importedAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.importedAt.$lte = new Date(`${req.query.to}T23:59:59.999Z`);
  }

  const [rows, total] = await Promise.all([
    SupplierInvoice.find(filter)
      .sort({ importedAt: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('importedBy', 'name email')
      .populate('supplierRef', 'name gstin phone')
      .lean(),
    SupplierInvoice.countDocuments(filter),
  ]);

  res.json({
    items: rows,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const getInvoice = asyncHandler(async (req, res) => {
  const inv = await SupplierInvoice.findById(req.params.id)
    .populate('importedBy', 'name email')
    .populate('supplierRef')
    .populate('lines.product', 'name slug category brand mrp stock')
    .lean();
  if (!inv) throw httpError(404, 'Invoice not found');
  res.json({ invoice: inv });
});

export const getInvoiceFile = asyncHandler(async (req, res) => {
  const invoice = await SupplierInvoice.findById(req.params.id).select('storagePath mimeType fileName');
  if (!invoice || !invoice.storagePath) throw httpError(404, 'Invoice file not found');

  const filePath = path.join(uploadDir(), invoice.storagePath);
  if (!fsSync.existsSync(filePath)) throw httpError(404, 'File missing from storage');

  res.setHeader('Content-Type', invoice.mimeType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(invoice.fileName || 'invoice')}"`);
  res.sendFile(filePath);
});

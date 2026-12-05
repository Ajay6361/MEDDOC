import Supplier from '../models/Supplier.js';
import SupplierInvoice from '../models/SupplierInvoice.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listSuppliers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};

  if (req.query.search) {
    const rx = new RegExp(String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: rx }, { gstin: rx }, { phone: rx }, { dlNo: rx }];
  }

  const [suppliers, total] = await Promise.all([
    Supplier.find(filter)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Supplier.countDocuments(filter),
  ]);

  // Aggregate invoice counts and total purchases for each supplier
  const supplierIds = suppliers.map((s) => s._id);
  const invoiceStats = await SupplierInvoice.aggregate([
    { $match: { supplierRef: { $in: supplierIds }, status: 'imported' } },
    {
      $group: {
        _id: '$supplierRef',
        invoiceCount: { $sum: 1 },
        totalAmountPaise: { $sum: '$totalPaise' },
        totalUnits: { $sum: '$totalQuantity' },
      },
    },
  ]);

  const statsMap = new Map(invoiceStats.map((st) => [String(st._id), st]));

  const items = suppliers.map((s) => ({
    ...s,
    invoiceCount: statsMap.get(String(s._id))?.invoiceCount || 0,
    totalPurchaseRupees: ((statsMap.get(String(s._id))?.totalAmountPaise || 0) / 100),
    totalUnitsSupplied: statsMap.get(String(s._id))?.totalUnits || 0,
  }));

  res.json({
    items,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const getSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id).lean();
  if (!supplier) throw httpError(404, 'Supplier not found');

  const invoices = await SupplierInvoice.find({ supplierRef: req.params.id })
    .sort({ importedAt: -1 })
    .limit(20)
    .lean();

  res.json({ supplier, invoices });
});

export const createSupplier = asyncHandler(async (req, res) => {
  const { name, gstin, address, phone, email, contactPerson, dlNo, fssai, bankDetails, notes } = req.body;
  if (!name || !name.trim()) throw httpError(400, 'Supplier name is required');

  if (gstin) {
    const exists = await Supplier.findOne({ gstin: gstin.trim().toUpperCase() });
    if (exists) throw httpError(409, 'A supplier with this GSTIN already exists');
  }

  const supplier = await Supplier.create({
    name: name.trim(),
    gstin: gstin ? gstin.trim().toUpperCase() : undefined,
    address: address?.trim(),
    phone: phone?.trim(),
    email: email?.trim(),
    contactPerson: contactPerson?.trim(),
    dlNo: dlNo?.trim(),
    fssai: fssai?.trim(),
    bankDetails,
    notes: notes?.trim(),
    isActive: true,
  });

  res.status(201).json({ supplier });
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await Supplier.findById(req.params.id);
  if (!supplier) throw httpError(404, 'Supplier not found');

  const { name, gstin, address, phone, email, contactPerson, dlNo, fssai, bankDetails, notes, isActive } = req.body;
  if (name !== undefined) supplier.name = name.trim();
  if (gstin !== undefined) supplier.gstin = gstin ? gstin.trim().toUpperCase() : undefined;
  if (address !== undefined) supplier.address = address?.trim();
  if (phone !== undefined) supplier.phone = phone?.trim();
  if (email !== undefined) supplier.email = email?.trim();
  if (contactPerson !== undefined) supplier.contactPerson = contactPerson?.trim();
  if (dlNo !== undefined) supplier.dlNo = dlNo?.trim();
  if (fssai !== undefined) supplier.fssai = fssai?.trim();
  if (bankDetails !== undefined) supplier.bankDetails = bankDetails;
  if (notes !== undefined) supplier.notes = notes?.trim();
  if (isActive !== undefined) supplier.isActive = Boolean(isActive);

  await supplier.save();
  res.json({ supplier });
});

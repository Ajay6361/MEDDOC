import mongoose from 'mongoose';

const invoiceLineSchema = new mongoose.Schema(
  {
    rowNo: Number,
    medicineName: { type: String, trim: true },
    brand: { type: String, trim: true },
    genericName: { type: String, trim: true },
    hsnCode: { type: String, trim: true },
    packSize: { type: String, trim: true },
    batchNumber: { type: String, trim: true, uppercase: true },
    manufacturingDate: Date,
    expiryDate: Date,
    quantity: { type: Number, min: 0 },
    freeQuantity: { type: Number, min: 0, default: 0 },
    purchasePricePaise: Number,
    mrpPaise: Number,
    gstPercent: Number,
    gstAmountPaise: Number,
    discountPercent: Number,
    totalPaise: Number,
    confidence: { type: Number, default: 90 },
    needsReview: [{ type: String }],
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  },
  { _id: false }
);

const supplierInvoiceSchema = new mongoose.Schema(
  {
    supplierRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', index: true },
    supplier: {
      name: { type: String, trim: true },
      address: { type: String, trim: true },
      gstin: { type: String, trim: true, uppercase: true },
      phone: { type: String, trim: true },
      email: { type: String, trim: true },
      dlNo: { type: String, trim: true },
    },
    invoiceNumber: { type: String, trim: true, maxlength: 60 },
    invoiceDate: Date,
    fileSha256: { type: String, required: true },
    fileName: String,
    storagePath: String,
    mimeType: String,
    sizeBytes: Number,
    status: {
      type: String,
      enum: ['uploaded', 'scanned', 'imported', 'cancelled'],
      default: 'imported',
      index: true,
    },
    subtotalPaise: Number,
    discountPaise: Number,
    taxPaise: Number,
    totalPaise: Number,
    itemCount: Number,
    totalQuantity: Number,
    freeQuantity: Number,
    ocrMethod: { type: String, default: 'ocr' },
    ocrRawText: String,
    scanWarnings: [{ type: String }],
    lines: [invoiceLineSchema],
    importedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    importedAt: Date,
  },
  { timestamps: true }
);

// Indexes
supplierInvoiceSchema.index({ fileSha256: 1 });
supplierInvoiceSchema.index(
  { 'supplier.gstin': 1, invoiceNumber: 1 },
  {
    partialFilterExpression: {
      'supplier.gstin': { $type: 'string' },
      invoiceNumber: { $type: 'string' },
    },
  }
);
supplierInvoiceSchema.index({ createdAt: -1 });

const SupplierInvoice = mongoose.model('SupplierInvoice', supplierInvoiceSchema);
export const PurchaseInvoice = SupplierInvoice;
export default SupplierInvoice;

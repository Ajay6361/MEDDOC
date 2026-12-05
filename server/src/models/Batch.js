import mongoose from 'mongoose';

// One record per product batch. Batch-wise quantities and expiry dates are maintained by the invoice import.
const batchSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    batchNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 30 },
    manufacturingDate: { type: Date },
    expiryDate: { type: Date, required: true, index: true },
    quantityReceived: { type: Number, min: 0, default: 0 },
    quantity: { type: Number, required: true, min: 0, default: 0 }, // Available quantity
    freeQuantity: { type: Number, min: 0, default: 0 },
    purchasePricePaise: { type: Number, min: 0 },
    mrpPaise: { type: Number, min: 0 },
    gstPercent: { type: Number, min: 0, max: 28 },
    supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', index: true },
    supplierInvoice: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierInvoice', index: true },
  },
  { timestamps: true }
);

batchSchema.index({ product: 1, batchNumber: 1 }, { unique: true });

const Batch = mongoose.model('Batch', batchSchema);
export const MedicineBatch = Batch;
export default Batch;

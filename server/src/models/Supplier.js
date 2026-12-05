import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160, index: true },
    gstin: { type: String, uppercase: true, trim: true },
    address: { type: String, trim: true, maxlength: 300 },
    phone: { type: String, trim: true, maxlength: 50 },
    email: { type: String, trim: true, lowercase: true, maxlength: 100 },
    contactPerson: { type: String, trim: true, maxlength: 100 },
    dlNo: { type: String, trim: true, maxlength: 100 }, // Drug License No
    fssai: { type: String, trim: true, maxlength: 50 },
    bankDetails: {
      bankName: { type: String, trim: true },
      accountNo: { type: String, trim: true },
      ifscCode: { type: String, trim: true, uppercase: true },
    },
    paymentTerms: { type: String, trim: true },
    notes: { type: String, trim: true, maxlength: 1000 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

supplierSchema.index({ gstin: 1 }, { unique: true, sparse: true });

export default mongoose.model('Supplier', supplierSchema);

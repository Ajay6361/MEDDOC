import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160, index: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    brand: { type: String, required: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, index: true },
    composition: { type: String, trim: true, maxlength: 200 },
    packSize: { type: String, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 2000 },
    price: { type: Number, required: true, min: 0 },
    mrp: { type: Number, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    hsnCode: { type: String, trim: true, maxlength: 20 },
    gstPercent: { type: Number, min: 0, max: 28, default: 5 },
    purchasePrice: { type: Number, min: 0 },
    requiresPrescription: { type: Boolean, default: false },
    quickDelivery: { type: Boolean, default: false },
    expiryDate: { type: Date },
    imageUrl: { type: String, trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);

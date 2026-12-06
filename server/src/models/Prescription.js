import mongoose from 'mongoose';

// New prescriptions are stored in Cloudflare R2 and use storageKey.
// Records created before the R2 move have storageProvider missing or 'local' and use storagePath on the old disk.
// Neither path is ever returned to clients.
//
// attachedOrder is set once, when an order is placed with this prescription.
// A prescription with attachedOrder set can never be attached to another order.
const prescriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    originalName: String,
    mimeType: String,
    sizeBytes: Number,
    storageProvider: { type: String, enum: ['r2', 'local'], default: 'local' },
    storageKey: { type: String, select: false },
    storagePath: { type: String, select: false },
    note: { type: String, maxlength: 500 },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    attachedOrder: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true, sparse: true, unique: true },
    attachedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    reviewNote: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

export default mongoose.model('Prescription', prescriptionSchema);
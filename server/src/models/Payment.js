import mongoose from 'mongoose';

// One record per Razorpay payment. The unique index makes duplicate webhook or callback deliveries harmless.
const paymentSchema = new mongoose.Schema(
  {
    razorpayPaymentId: { type: String, required: true, unique: true },
    razorpayOrderId: { type: String, index: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', index: true },
    amountPaise: Number,
    status: { type: String, enum: ['captured', 'failed'], required: true },
    method: String,
    source: { type: String, enum: ['callback', 'webhook'] },
  },
  { timestamps: true }
);

export default mongoose.model('Payment', paymentSchema);

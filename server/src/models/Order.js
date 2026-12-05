import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    brand: String,
    slug: String,
    requiresPrescription: Boolean,
    unitPricePaise: Number,
    mrpPaise: Number,
    qty: Number,
    lineTotalPaise: Number,
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    items: { type: [orderItemSchema], required: true },
    address: {
      fullName: String, phone: String, line1: String, line2: String,
      city: String, state: String, postalCode: String,
    },
    subtotalPaise: { type: Number, required: true },
    discountPaise: { type: Number, required: true },
    deliveryFeePaise: { type: Number, required: true },
    totalPaise: { type: Number, required: true },
    status: {
      type: String,
      enum: ['pending_payment', 'placed', 'packed', 'dispatched', 'delivered', 'cancelled'],
      default: 'pending_payment',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refund_initiated', 'refunded'],
      default: 'pending',
      index: true,
    },
    requiresPrescription: { type: Boolean, default: false },
    prescription: { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription' },
    reservedStock: { type: Boolean, default: false },
    razorpayOrderId: { type: String, index: true, sparse: true },
    razorpayPaymentId: { type: String },
    refunds: [
      {
        razorpayRefundId: String,
        amountPaise: Number,
        status: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
    statusHistory: [{ status: String, at: { type: Date, default: Date.now }, by: String }],
  },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);

import mongoose from 'mongoose';

const inventoryMovementSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    batch: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', index: true },
    change: { type: Number, required: true },
    reason: {
      type: String,
      enum: ['reserve', 'release', 'cancel_restore', 'restock', 'manual_adjust', 'sale', 'write_off'],
      required: true,
    },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    supplierInvoice: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierInvoice', index: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
  },
  { timestamps: true }
);

inventoryMovementSchema.index({ createdAt: -1 });

const InventoryMovement = mongoose.model('InventoryMovement', inventoryMovementSchema);
export const InventoryTransaction = InventoryMovement;
export default InventoryMovement;

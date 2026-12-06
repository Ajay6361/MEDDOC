import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Order from '../models/Order.js';
import Prescription from '../models/Prescription.js';

// One-time step: records which order each existing prescription belongs to.
// Nothing is deleted. Orders keep their original prescription.
//   Dry run (changes nothing):  node src/scripts/linkPrescriptionsToOrders.js
//   Apply the links:            node src/scripts/linkPrescriptionsToOrders.js --apply
const apply = process.argv.includes('--apply');

await connectDB();

const orders = await Order.find({ prescription: { $ne: null } })
  .sort({ createdAt: 1 })
  .select('orderNumber prescription createdAt')
  .lean();

const claimedBy = new Set();
let linked = 0;
let skipped = 0;

for (const order of orders) {
  const rxId = String(order.prescription);

  // If two orders point at the same prescription, the earliest order keeps it.
  if (claimedBy.has(rxId)) {
    skipped++;
    console.log(`SKIP     order ${order.orderNumber}: prescription ${rxId} also used by an earlier order`);
    continue;
  }
  claimedBy.add(rxId);

  const rx = await Prescription.findById(order.prescription).select('attachedOrder').lean();
  if (!rx) {
    skipped++;
    console.log(`MISSING  order ${order.orderNumber}: prescription record ${rxId} not found`);
    continue;
  }
  if (rx.attachedOrder) {
    console.log(`OK       order ${order.orderNumber}: already linked`);
    continue;
  }

  linked++;
  console.log(`LINK     order ${order.orderNumber} -> prescription ${rxId}`);
  if (apply) {
    await Prescription.updateOne(
      { _id: order.prescription, attachedOrder: { $exists: false } },
      { $set: { attachedOrder: order._id, attachedAt: order.createdAt } }
    );
  }
}

console.log(`\nLinked: ${linked}   Skipped: ${skipped}`);
console.log(apply ? 'Links written.' : 'Dry run only. Nothing was changed. Run again with --apply to write the links.');

await mongoose.disconnect();
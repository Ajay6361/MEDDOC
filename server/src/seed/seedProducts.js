import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Product from '../models/Product.js';
import { sampleProducts } from './sampleProducts.js';

// Run with: npm run seed. Replaces only the sample products, matched by slug.
async function seed() {
  await connectDB();
  for (const p of sampleProducts) {
    await Product.updateOne({ slug: p.slug }, { $set: p }, { upsert: true });
  }
  console.log(`Seeded ${sampleProducts.length} sample products`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});

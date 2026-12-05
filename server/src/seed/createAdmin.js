import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';

// Creates or promotes the admin account from ADMIN_EMAIL and ADMIN_PASSWORD in .env.
async function run() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    throw new Error('Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in .env');
  }
  await connectDB();
  const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.updateOne(
    { email: ADMIN_EMAIL.toLowerCase() },
    { $set: { role: 'admin', isActive: true, passwordHash: hash }, $setOnInsert: { name: 'MedDoc Admin' } },
    { upsert: true }
  );
  console.log(`Admin account ready for ${ADMIN_EMAIL}`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});

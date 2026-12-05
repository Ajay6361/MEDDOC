import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Batch from '../models/Batch.js';
import InventoryMovement from '../models/InventoryMovement.js';
import { httpError } from '../utils/httpError.js';

const escapeRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toPaise = (rupees) => Math.round(Number(rupees) * 100);
const isoToDate = (iso) => new Date(`${iso}T00:00:00Z`);

async function uniqueSlug(name, session) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'medicine';
  let slug = base;
  let n = 2;
  while (await Product.exists({ slug }).session(session)) slug = `${base}-${n++}`;
  return slug;
}

// Adds every medicine in one transaction. Either all rows are saved, or none are.
export async function importBulkProducts({ staff, rows }) {
  const today = new Date();
  const seen = new Set();
  rows.forEach((r, i) => {
    const rowNo = i + 1;
    if (r.expiryDate && isoToDate(r.expiryDate) < today) {
      throw httpError(400, `Row ${rowNo}: batch ${r.batchNumber} has already expired`);
    }
    if (r.batchNumber) {
      const key = `${r.name.toLowerCase()}|${r.brand.toLowerCase()}|${r.batchNumber}`;
      if (seen.has(key)) throw httpError(400, `Row ${rowNo} repeats a medicine and batch already in this list`);
      seen.add(key);
      if (!(r.quantity + (r.freeQuantity || 0) > 0)) throw httpError(400, `Row ${rowNo}: a batch needs a quantity above zero`);
    }
  });

  const session = await mongoose.startSession();
  let result = null;
  try {
    await session.withTransaction(async () => {
      const s = { productsCreated: 0, productsUpdated: 0, batchesCreated: 0, batchesUpdated: 0, unitsAdded: 0, warnings: [], products: [] };

      for (const [i, r] of rows.entries()) {
        const rowNo = i + 1;
        let product = await Product.findOne({
          name: new RegExp(`^${escapeRx(r.name)}$`, 'i'),
          brand: new RegExp(`^${escapeRx(r.brand)}$`, 'i'),
        }).session(session);

        if (!product) {
          const slug = await uniqueSlug(r.name, session);
          [product] = await Product.create(
            [{
              name: r.name,
              slug,
              brand: r.brand,
              category: r.category,
              packSize: r.packSize || undefined,
              price: r.price,
              mrp: r.mrp,
              purchasePrice: r.purchasePrice ?? undefined,
              stock: 0,
              requiresPrescription: r.requiresPrescription,
              isActive: r.isActive,
            }],
            { session }
          );
          s.productsCreated += 1;
        } else {
          // The prescription choice is always taken from the list. Prices are never overwritten here.
          product.requiresPrescription = r.requiresPrescription;
          await product.save({ session });
          s.productsUpdated += 1;
          if (product.mrp != null && toPaise(product.mrp) !== toPaise(r.mrp)) {
            s.warnings.push({ rowNo, message: `MRP ${r.mrp} differs from the product MRP ${product.mrp}. The product MRP was kept.` });
          }
        }
        s.products.push({ id: String(product._id), name: product.name, requiresPrescription: product.requiresPrescription });

        const freeQuantity = r.freeQuantity || 0;
        const stockAdded = r.quantity + freeQuantity;
        if (stockAdded > 0) {
          if (r.batchNumber) {
            const expiry = isoToDate(r.expiryDate);
            const batch = await Batch.findOne({ product: product._id, batchNumber: r.batchNumber }).session(session);
            if (batch) {
              if (batch.expiryDate.toISOString().slice(0, 10) !== r.expiryDate) {
                throw httpError(409, `Batch ${r.batchNumber} of ${r.name} already exists with a different expiry date. Nothing was imported.`);
              }
              batch.quantity += stockAdded;
              batch.quantityReceived = (batch.quantityReceived || 0) + stockAdded;
              batch.freeQuantity = (batch.freeQuantity || 0) + freeQuantity;
              if (r.purchasePrice != null) batch.purchasePricePaise = toPaise(r.purchasePrice);
              batch.mrpPaise = toPaise(r.mrp);
              await batch.save({ session });
              s.batchesUpdated += 1;
            } else {
              await Batch.create(
                [{
                  product: product._id,
                  batchNumber: r.batchNumber,
                  expiryDate: expiry,
                  quantity: stockAdded,
                  quantityReceived: stockAdded,
                  freeQuantity,
                  ...(r.purchasePrice != null && { purchasePricePaise: toPaise(r.purchasePrice) }),
                  mrpPaise: toPaise(r.mrp),
                }],
                { session }
              );
              s.batchesCreated += 1;
            }
          }
          await Product.updateOne({ _id: product._id }, { $inc: { stock: stockAdded } }, { session });
          await InventoryMovement.create(
            [{
              product: product._id,
              change: stockAdded,
              reason: 'restock',
              by: staff._id,
              note: r.batchNumber ? `Bulk add · batch ${r.batchNumber}` : 'Bulk add · no batch',
            }],
            { session }
          );
          s.unitsAdded += stockAdded;
        }
      }
      result = s;
    });
  } catch (err) {
    if (err.code === 11000) throw httpError(409, 'A product or batch already exists. Nothing was imported.');
    throw err;
  } finally {
    await session.endSession();
  }
  return result;
}

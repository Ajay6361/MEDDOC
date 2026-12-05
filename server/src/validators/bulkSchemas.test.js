import assert from 'node:assert/strict';
import test from 'node:test';
import { bulkProductsSchema } from './bulkSchemas.js';

const row = {
  name: 'Medicine 10T',
  brand: 'ABC',
  category: 'medicines',
  batchNumber: 'A1234',
  expiryDate: '2028-05-31',
  quantity: 5,
  mrp: 8,
  price: 8,
  requiresPrescription: false,
  isActive: true,
};

test('bulk imports default free quantity to zero and accept invoice purchase cost', () => {
  const parsed = bulkProductsSchema.parse({ rows: [{ ...row, purchasePrice: 4.5 }] });
  assert.equal(parsed.rows[0].freeQuantity, 0);
  assert.equal(parsed.rows[0].purchasePrice, 4.5);
});

test('bulk imports reject billed and free quantities above the row limit', () => {
  const result = bulkProductsSchema.safeParse({
    rows: [{ ...row, quantity: 1000000, freeQuantity: 1 }],
  });
  assert.equal(result.success, false);
});

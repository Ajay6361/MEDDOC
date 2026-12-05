import assert from 'node:assert/strict';
import test from 'node:test';
import { parseInvoiceTsv } from './supplierInvoiceOcr.js';

const word = (left, top, text) => [5, 1, 1, 1, 1, 1, left, top, Math.max(20, text.length * 8), 20, 90, text].join('\t');

test('parses invoice medicine fields and leaves uncertain quantities for review', () => {
  const tsv = [
    'level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext',
    word(540, 390, 'PRODUCT'),
    word(900, 390, 'PACK'),
    word(1000, 390, 'BATCH'),
    word(1200, 390, 'EXP'),
    word(1400, 390, 'RATE'),
    word(1550, 390, 'MRP'),
    word(1750, 390, 'VALUE'),
    word(100, 500, '1'),
    word(200, 500, 'ABC'),
    word(350, 500, '30049011'),
    word(520, 500, 'MEDICINE'),
    word(700, 500, '10T'),
    word(900, 500, '10T'),
    word(1000, 500, 'A1234'),
    word(1200, 500, '05/28'),
    word(1400, 500, '4.50'),
    word(1550, 500, '8.00'),
    word(1650, 500, '5.00'),
    word(1750, 500, '9.00'),
  ].join('\n');

  const [row] = parseInvoiceTsv(tsv);

  assert.equal(row.name, 'MEDICINE 10T');
  assert.equal(row.brand, 'ABC');
  assert.equal(row.packSize, '10T');
  assert.equal(row.batchNumber, 'A1234');
  assert.equal(row.expiry, '05/2028');
  assert.equal(row.purchasePrice, '4.5');
  assert.equal(row.mrp, '8');
  assert.equal(row.price, '8');
  assert.equal(row.quantity, '');
});

test('returns no rows when OCR output has no medicine table', () => {
  assert.deepEqual(parseInvoiceTsv('level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext'), []);
});

import { createRequire } from 'node:module';
import sharp from 'sharp';
import { createWorker } from 'tesseract.js';
import { httpError } from '../utils/httpError.js';

const require = createRequire(import.meta.url);
const englishData = require('@tesseract.js-data/eng');
const MAX_IMAGE_PIXELS = 40000000;
const MONEY = /^\d[\d,]*(?:\.\d{1,2})?$/;
const EXPIRY = /^(0?[1-9]|1[0-2])[/-](\d{2}|\d{4})$/;

const center = (word) => word.left + word.width / 2;
const centerY = (word) => word.top + word.height / 2;
const textOf = (word) => word.text.trim().toUpperCase();

function parseWords(tsv) {
  const lines = tsv.trim().split(/\r?\n/);
  return lines.slice(1).flatMap((line) => {
    const cells = line.split('\t');
    if (cells[0] !== '5' || !cells[11]?.trim()) return [];
    const [left, top, width, height, confidence] = cells.slice(6, 11).map(Number);
    if (![left, top, width, height, confidence].every(Number.isFinite)) return [];
    return [{ left, top, width, height, confidence, text: cells[11].trim() }];
  });
}

function headerGroups(words) {
  const labels = /^(PRODUCT|NAME|MEDICINE|ITEM|PACK|BATCH|QTY|QUANTITY|FREE|EXP|EXPIRY|RATE|MRP|VALUE|MFR)$/;
  const groups = new Map();
  for (const word of words) {
    const text = textOf(word).replace(/[.:]/g, '');
    if (!labels.test(text)) continue;
    const bucket = Math.round(centerY(word) / 24);
    const group = groups.get(bucket) || [];
    group.push({ ...word, label: text });
    groups.set(bucket, group);
  }
  return [...groups.values()].sort((a, b) => b.length - a.length)[0] || [];
}

function findHeaderX(headers, labels) {
  const matches = headers.filter((word) => labels.includes(word.label));
  if (!matches.length) return null;
  return matches.reduce((sum, word) => sum + center(word), 0) / matches.length;
}

function parseMoney(word) {
  const cleaned = word.text.replace(/[₹]/g, '').replace(/,/g, '');
  if (!MONEY.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : null;
}

function expiryValue(words) {
  const word = words.find((item) => EXPIRY.test(textOf(item)));
  if (!word) return '';
  const [, month, yearText] = textOf(word).match(EXPIRY);
  const year = yearText.length === 2 ? `20${yearText}` : yearText;
  return `${month.padStart(2, '0')}/${year}`;
}

function parseInvoiceRows(words) {
  const headers = headerGroups(words);
  const headerY = headers.length ? headers.reduce((sum, word) => sum + centerY(word), 0) / headers.length : 0;
  const productX = findHeaderX(headers, ['PRODUCT', 'NAME', 'MEDICINE', 'ITEM']) ?? 0;
  const packX = findHeaderX(headers, ['PACK']);
  const rateX = findHeaderX(headers, ['RATE']);
  const valueX = findHeaderX(headers, ['VALUE']);
  const mrpHeaders = headers.filter((word) => word.label === 'MRP').sort((a, b) => center(a) - center(b));
  const mrpHeader = mrpHeaders.find((word) => (rateX == null || center(word) > rateX) && (valueX == null || center(word) < valueX));
  const mrpX = mrpHeader ? center(mrpHeader) : null;

  if (headerY === 0 || productX === 0) return [];

  const footerY = words
    .filter((word) => centerY(word) > headerY + 100 && /^(GOODS|TAXABLE|BANK)$/.test(textOf(word)))
    .reduce((lowest, word) => Math.min(lowest, centerY(word)), Infinity);
  const rowLimit = Number.isFinite(footerY) ? footerY : Infinity;
  const anchors = words
    .filter((word) => {
      const y = centerY(word);
      const x = center(word);
      return /^\d{1,3}$/.test(word.text) && x < productX - 100 && y > headerY + 12 && y < rowLimit && word.confidence >= 15;
    })
    .map((word) => ({ number: Number(word.text), y: centerY(word), x: center(word) }))
    .filter((anchor, index, list) => list.findIndex((other) => other.number === anchor.number && Math.abs(other.y - anchor.y) < 14) === index)
    .sort((a, b) => a.y - b.y);

  if (!anchors.length) return [];
  const gaps = anchors.slice(1).map((anchor, index) => anchor.y - anchors[index].y).filter((gap) => gap > 8);
  const rowTolerance = gaps.length ? Math.max(14, Math.min(24, gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)] * 0.48)) : 18;

  return anchors.map((anchor) => {
    const rowWords = words
      .filter((word) => Math.abs(centerY(word) - anchor.y) <= rowTolerance)
      .sort((a, b) => center(a) - center(b));
    const hsnIndex = rowWords.findIndex((word) => /^\d{6,10}$/.test(word.text));
    const hsnX = hsnIndex >= 0 ? center(rowWords[hsnIndex]) : productX - 150;
    const nameEndX = packX != null ? packX - 70 : rateX ?? productX + 260;
    const name = rowWords
      .filter((word) => center(word) > hsnX && center(word) < nameEndX - 20)
      .map((word) => word.text.replace(/^[|/()[\]]+|[|/()[\]]+$/g, ''))
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .replace(/^[^A-Z0-9]+/i, '')
      .trim();

    const pack = packX == null
      ? ''
      : rowWords
        .filter((word) => Math.abs(center(word) - packX) < 100)
        .sort((a, b) => Math.abs(center(a) - packX) - Math.abs(center(b) - packX))[0]?.text || '';
    const dates = rowWords.filter((word) => EXPIRY.test(textOf(word)));
    const expiry = expiryValue(dates);
    const expiryX = dates.length ? center(dates[0]) : Infinity;
    const batch = rowWords.find((word) => {
      const x = center(word);
      const value = textOf(word);
      return x > (packX ?? hsnX) + 35
        && x < expiryX
        && /^[A-Z0-9-]{4,}$/i.test(value)
        && ((/[A-Z]/i.test(value) && /\d/.test(value)) || /^\d{5,}$/.test(value));
    })?.text || '';
    const brand = hsnIndex > 0
      ? rowWords.slice(0, hsnIndex).filter((word) => center(word) > anchor.x + 8).map((word) => word.text).join(' ').replace(/^[^A-Z0-9]+/i, '')
      : '';
    const moneyWords = rowWords
      .map((word) => ({ word, value: parseMoney(word) }))
      .filter((entry) => entry.value != null);
    const purchaseEntry = rateX == null
      ? moneyWords[0]
      : moneyWords
        .filter((entry) => center(entry.word) >= rateX - 65)
        .sort((a, b) => Math.abs(center(a.word) - rateX) - Math.abs(center(b.word) - rateX))[0];
    const afterPurchase = moneyWords.filter((entry) =>
      center(entry.word) > (purchaseEntry ? center(purchaseEntry.word) + 20 : -Infinity)
      && (valueX == null || center(entry.word) < valueX - 40)
    );
    const mrpEntry = mrpX == null
      ? afterPurchase[0]
      : afterPurchase.sort((a, b) => Math.abs(center(a.word) - mrpX) - Math.abs(center(b.word) - mrpX))[0];
    const purchasePrice = purchaseEntry?.value;
    const mrp = mrpEntry?.value ?? moneyWords[1]?.value;
    const confidenceWords = rowWords.filter((word) => word.confidence > 0);
    const confidence = confidenceWords.length
      ? Math.round(confidenceWords.reduce((sum, word) => sum + word.confidence, 0) / confidenceWords.length)
      : 0;

    return {
      name,
      brand: brand.trim(),
      category: 'medicines',
      packSize: pack.trim(),
      batchNumber: batch.trim().toUpperCase(),
      expiry,
      quantity: '',
      freeQuantity: '0',
      purchasePrice: purchasePrice == null ? '' : String(purchasePrice),
      mrp: mrp == null ? '' : String(mrp),
      price: mrp == null ? '' : String(mrp),
      requiresPrescription: false,
      isActive: true,
      ocrConfidence: confidence,
      ocrSource: 'invoice',
    };
  }).filter((row) => row.name.length >= 2);
}

function scoreCandidate(data, rows) {
  const text = data.text.toLowerCase();
  const invoiceClues = ['invoice', 'product', 'batch', 'mrp', 'qty', 'rate'].filter((word) => text.includes(word)).length;
  const fieldCount = rows.reduce((count, row) => count + ['name', 'brand', 'batchNumber', 'expiry', 'purchasePrice', 'mrp'].filter((field) => row[field]).length, 0);
  return rows.length * 1000 + fieldCount * 10 + invoiceClues * 5 + data.confidence;
}

export function parseInvoiceTsv(tsv) {
  return parseInvoiceRows(parseWords(tsv));
}

export async function scanSupplierInvoice(buffer) {
  const metadata = await sharp(buffer).metadata();
  if (!metadata.width || !metadata.height || metadata.width * metadata.height > MAX_IMAGE_PIXELS) {
    throw httpError(413, 'Invoice image is too large to scan');
  }

  const worker = await createWorker('eng', 1, {
    langPath: englishData.langPath,
    logger: () => {},
  });
  let best = null;
  try {
    await worker.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' });
    for (const angle of [0, 90, 180, 270]) {
      const image = await sharp(buffer)
        .rotate(angle)
        .resize({ width: 3072, height: 3072, fit: 'inside' })
        .grayscale()
        .normalize()
        .sharpen()
        .png()
        .toBuffer();
      const { data } = await worker.recognize(image, {}, { text: true, tsv: true });
      const rows = parseInvoiceTsv(data.tsv || '');
      const score = scoreCandidate(data, rows);
      if (!best || score > best.score) best = { score, rows };
    }
  } finally {
    await worker.terminate();
  }

  if (!best?.rows.length) {
    throw httpError(422, 'Could not detect medicine rows. Try a clearer, upright invoice image.');
  }
  if (best.rows.length > 300) throw httpError(422, 'This invoice contains more than 300 detected rows. Split it into smaller uploads.');

  return {
    rows: best.rows,
    warnings: [
      'Check every OCR result before importing. Enter billed quantities manually and verify free quantities because invoice handwriting may not scan reliably.',
      'Prescription status is not read from the invoice and defaults to No. Category defaults to medicines; the invoice MFR code is used as Brand. Review these fields.',
    ],
  };
}

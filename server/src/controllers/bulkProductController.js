import { importBulkProducts } from '../services/bulkProductService.js';
import { scanSupplierInvoice } from '../services/supplierInvoiceOcr.js';
import { detectMimeType } from '../middleware/upload.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { audit } from '../utils/audit.js';
import { httpError } from '../utils/httpError.js';

const INVOICE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png']);

export const scanBulkInvoice = asyncHandler(async (req, res) => {
  if (!req.file) throw httpError(400, 'Choose an invoice image first');
  const mimeType = detectMimeType(req.file.buffer);
  if (!INVOICE_IMAGE_TYPES.has(mimeType)) throw httpError(415, 'Upload a valid JPEG or PNG invoice image');

  const result = await scanSupplierInvoice(req.file.buffer);
  res.json(result);
});

export const bulkProducts = asyncHandler(async (req, res) => {
  const summary = await importBulkProducts({ staff: req.user, rows: req.body.rows });
  await audit(req, 'product.bulk_add', null, {
    productsCreated: summary.productsCreated,
    productsUpdated: summary.productsUpdated,
    unitsAdded: summary.unitsAdded,
  });
  res.status(201).json({ summary });
});

import multer from 'multer';
import { httpError } from '../utils/httpError.js';

const ALLOWED = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const ALLOWED_INVOICE_IMAGES = new Set(['image/jpeg', 'image/png']);

// Files stay in memory until the controller checks their real content type and saves them privately.
export const prescriptionUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(httpError(415, 'Only JPG, PNG or PDF files are accepted'));
    cb(null, true);
  },
}).single('prescription');

export const invoiceImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_INVOICE_IMAGES.has(file.mimetype)) return cb(httpError(415, 'Upload a JPEG or PNG invoice image'));
    cb(null, true);
  },
}).single('invoice');

// Checks magic bytes so a renamed file cannot pass as an allowed type.
export function detectMimeType(buffer) {
  if (buffer.length >= 4 && buffer.slice(0, 4).toString('latin1') === '%PDF') return 'application/pdf';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 4 && buffer[0] === 0x89 && buffer.slice(1, 4).toString('latin1') === 'PNG') return 'image/png';
  return null;
}

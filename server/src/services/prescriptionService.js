import fs from 'node:fs/promises';
import path from 'node:path';
import Prescription from '../models/Prescription.js';
import { httpError } from '../utils/httpError.js';
import { detectMimeType } from '../middleware/upload.js';
import { buildPrescriptionKey, putPrescriptionObject, deletePrescriptionObject } from './r2Storage.js';

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf' };

// Legacy disk folder. Used only for prescriptions uploaded before the R2 move.
const legacyDir = () => path.resolve(process.env.PRIVATE_UPLOAD_DIR || './private-uploads');

// New prescriptions go to Cloudflare R2.
export async function savePrescription(user, file, note) {
  const real = detectMimeType(file.buffer);
  if (!real || real !== file.mimetype) {
    throw httpError(415, 'The file content does not match an accepted JPG, PNG or PDF');
  }

  const key = buildPrescriptionKey(user._id, EXT[real]);
  await putPrescriptionObject({ key, buffer: file.buffer, mimeType: real });

  try {
    return await Prescription.create({
      user: user._id,
      originalName: path.basename(file.originalname).slice(0, 120),
      mimeType: real,
      sizeBytes: file.size,
      storageProvider: 'r2',
      storageKey: key,
      note,
    });
  } catch (err) {
    // If the database save fails, remove the uploaded file so no unlinked copy is left behind.
    await deletePrescriptionObject(key).catch(() => {});
    throw err;
  }
}

// Legacy only: returns the path of a file saved on the old local disk.
export function prescriptionFilePath(storedName) {
  if (!/^[a-f0-9]{48}\.(jpg|png|pdf)$/.test(storedName)) throw httpError(500, 'Stored file is invalid');
  return path.join(legacyDir(), storedName);
}
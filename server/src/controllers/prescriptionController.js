import fs from 'node:fs';
import Prescription from '../models/Prescription.js';
import { savePrescription, prescriptionFilePath } from '../services/prescriptionService.js';
import { createPrescriptionViewLink } from '../services/r2Storage.js';
import { httpError } from '../utils/httpError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const uploadPrescription = asyncHandler(async (req, res) => {
  if (!req.file) throw httpError(400, 'Choose a prescription file to upload');
  const rx = await savePrescription(req.user, req.file, req.body.note);
  res.status(201).json({ prescription: rx });
});

export const listMyPrescriptions = asyncHandler(async (req, res) => {
  const items = await Prescription.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ prescriptions: items });
});

// Owners can view their own file. Pharmacists and admins can view any file.
// R2 files: the backend checks access, then redirects to a link that expires in 5 minutes.
// Older local files: streamed from the old disk folder as before.
export const streamPrescriptionFile = asyncHandler(async (req, res) => {
  const rx = await Prescription.findById(req.params.id).select('+storagePath +storageKey');
  if (!rx) throw httpError(404, 'Prescription not found');
  const isOwner = String(rx.user) === String(req.user._id);
  const isStaff = ['admin', 'pharmacist'].includes(req.user.role);
  if (!isOwner && !isStaff) throw httpError(404, 'Prescription not found');

  res.set({
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });

  if (rx.storageProvider === 'r2') {
    if (!rx.storageKey) throw httpError(404, 'File is no longer available');
    const url = await createPrescriptionViewLink(rx.storageKey, rx.originalName);
    return res.redirect(302, url);
  }

  // Legacy records saved on the old local disk.
  if (!rx.storagePath) throw httpError(404, 'File is no longer available');
  const fullPath = prescriptionFilePath(rx.storagePath);
  if (!fs.existsSync(fullPath)) throw httpError(404, 'File is no longer available');
  res.set({
    'Content-Type': rx.mimeType,
    'Content-Disposition': `inline; filename="${encodeURIComponent(rx.originalName || 'prescription')}"`,
  });
  fs.createReadStream(fullPath).pipe(res);
});
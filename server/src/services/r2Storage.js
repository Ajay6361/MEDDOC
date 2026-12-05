import crypto from 'node:crypto';
import {
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getR2Client, getR2Bucket } from '../config/r2.js';
import { httpError } from '../utils/httpError.js';

// Admin view links expire after 5 minutes.
const VIEW_LINK_SECONDS = 300;

// Every prescription key must start with this prefix. This stops the helper from touching other objects by mistake.
const KEY_PREFIX = 'prescriptions/';

function assertValidKey(key) {
  if (typeof key !== 'string' || !key.startsWith(KEY_PREFIX) || key.includes('..')) {
    throw httpError(500, 'Stored file reference is invalid');
  }
}

// Random file names mean customers cannot guess other prescriptions.
// Example result: prescriptions/65f1a.../9c2e...d1.jpg
export function buildPrescriptionKey(userId, extension) {
  return `${KEY_PREFIX}${String(userId)}/${crypto.randomBytes(24).toString('hex')}${extension}`;
}

// Saves the file. The buffer is never logged.
export async function putPrescriptionObject({ key, buffer, mimeType }) {
  assertValidKey(key);
  try {
    await getR2Client().send(new PutObjectCommand({
      Bucket: getR2Bucket(),
      Key: key,
      Body: buffer,
      ContentType: mimeType,
    }));
  } catch (err) {
    console.error('R2 upload failed:', err.name);
    throw httpError(503, 'File storage is temporarily unavailable. Please try again.');
  }
}

// Returns true only if the object exists in R2.
export async function prescriptionObjectExists(key) {
  assertValidKey(key);
  try {
    await getR2Client().send(new HeadObjectCommand({ Bucket: getR2Bucket(), Key: key }));
    return true;
  } catch (err) {
    if (err.name === 'NotFound' || err.$metadata?.httpStatusCode === 404) return false;
    console.error('R2 check failed:', err.name);
    throw httpError(503, 'File storage is temporarily unavailable. Please try again.');
  }
}

// Builds a short-lived link that opens the file directly from R2.
// Only call this after the backend has checked that the user is allowed to see the file.
export async function createPrescriptionViewLink(key, originalName) {
  assertValidKey(key);
  // Remove characters that could break the Content-Disposition header.
  const safeName = (originalName || 'prescription').replace(/[^\w.\- ]/g, '_').slice(0, 120);
  try {
    return await getSignedUrl(
      getR2Client(),
      new GetObjectCommand({
        Bucket: getR2Bucket(),
        Key: key,
        ResponseContentDisposition: `inline; filename="${safeName}"`,
      }),
      { expiresIn: VIEW_LINK_SECONDS }
    );
  } catch (err) {
    console.error('R2 link creation failed:', err.name);
    throw httpError(503, 'File storage is temporarily unavailable. Please try again.');
  }
}

export async function deletePrescriptionObject(key) {
  assertValidKey(key);
  try {
    await getR2Client().send(new DeleteObjectCommand({ Bucket: getR2Bucket(), Key: key }));
  } catch (err) {
    console.error('R2 delete failed:', err.name);
    throw httpError(503, 'File storage is temporarily unavailable. Please try again.');
  }
}
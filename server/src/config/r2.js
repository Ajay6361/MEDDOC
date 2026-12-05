import { S3Client } from '@aws-sdk/client-s3';

// Environment variables are read inside functions, not at import time.
// This avoids a common problem where dotenv has not loaded yet when this file runs.
export function getR2Config() {
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(
      'R2 storage is not configured. Check R2_ENDPOINT, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET.'
    );
  }
  return { endpoint, accessKeyId, secretAccessKey, bucket };
}

let client = null;

// One shared client for the whole server.
export function getR2Client() {
  if (!client) {
    const cfg = getR2Config();
    client = new S3Client({
      region: 'auto', // R2 requires this value
      endpoint: cfg.endpoint,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
  }
  return client;
}

export function getR2Bucket() {
  return getR2Config().bucket;
}
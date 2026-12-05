import 'dotenv/config';
import {
  PutObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getR2Client, getR2Bucket } from '../config/r2.js';

const s3 = getR2Client();
const Bucket = getR2Bucket();
const Key = `healthcheck/${Date.now()}.txt`;

try {
  await s3.send(new PutObjectCommand({
    Bucket,
    Key,
    Body: 'R2 connection test',
    ContentType: 'text/plain',
  }));
  console.log('Upload OK:', Key);

  const head = await s3.send(new HeadObjectCommand({ Bucket, Key }));
  console.log('Read back OK, size in bytes:', head.ContentLength);

  await s3.send(new DeleteObjectCommand({ Bucket, Key }));
  console.log('Delete OK');
} catch (err) {
  console.error('R2 test failed:', err.name, '-', err.message);
  if (err.name === 'NoSuchBucket') {
    console.error(
      'Check that R2_BUCKET exactly matches an existing bucket and R2_ENDPOINT uses the account that owns it.'
    );
  }
  process.exitCode = 1;
}
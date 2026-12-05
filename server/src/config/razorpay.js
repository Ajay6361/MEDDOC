import Razorpay from 'razorpay';
import { httpError } from '../utils/httpError.js';

let client = null;

// Payments stay disabled until test keys are configured. Nothing is faked.
export function getRazorpay() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw httpError(503, 'Online payments are not configured on this server');
  }
  if (!client) {
    client = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  }
  return client;
}

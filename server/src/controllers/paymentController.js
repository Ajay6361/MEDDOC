import { verifyWebhookSignature, handleWebhookEvent } from '../services/paymentService.js';

// Raw body is required for signature checks, so this route is mounted before express.json().
export async function razorpayWebhook(req, res) {
  const signature = req.headers['x-razorpay-signature'];
  if (!verifyWebhookSignature(req.body, signature)) return res.status(400).json({ message: 'Invalid signature' });
  try {
    await handleWebhookEvent(JSON.parse(req.body.toString('utf8')));
    res.json({ ok: true });
  } catch (err) {
    // Non-2xx makes Razorpay retry the event later, which is what we want for transient failures.
    console.error('Webhook processing failed:', err.message);
    res.status(500).json({ message: 'Processing failed' });
  }
}

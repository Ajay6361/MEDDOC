import { Router } from 'express';
import express from 'express';
import { razorpayWebhook } from '../controllers/paymentController.js';

const router = Router();
router.post('/webhook', express.raw({ type: 'application/json', limit: '1mb' }), razorpayWebhook);

export default router;

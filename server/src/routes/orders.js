import { Router } from 'express';
import * as orders from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, verifyPaymentSchema } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);
router.get('/', orders.listOrders);
router.post('/', validate(createOrderSchema), orders.createOrder);
router.get('/:id', orders.getOrder);
router.post('/:id/confirm-payment', validate(verifyPaymentSchema), orders.confirmPayment);
router.post('/:id/cancel', orders.cancelOrder);

export default router;

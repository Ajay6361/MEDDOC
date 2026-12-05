import { Router } from 'express';
import * as cart from '../controllers/cartController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { cartAddSchema, cartUpdateSchema } from '../validators/schemas.js';

const router = Router();
router.use(requireAuth);
router.get('/', cart.getCart);
router.post('/items', validate(cartAddSchema), cart.addToCart);
router.patch('/items/:productId', validate(cartUpdateSchema), cart.updateCartItem);
router.delete('/items/:productId', cart.removeCartItem);

export default router;

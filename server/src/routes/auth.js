import { Router } from 'express';
import rateLimit from './rateLimit.js';
import * as auth from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema } from '../validators/schemas.js';
import { z } from 'zod';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many attempts. Please wait a few minutes.' });

router.post('/register', authLimiter, validate(registerSchema), auth.register);
router.post('/login', authLimiter, validate(loginSchema), auth.login);
router.post('/logout', auth.logout);
router.get('/me', requireAuth, auth.me);
router.patch('/me', requireAuth, validate(z.object({ name: z.string().trim().min(2).max(80).optional(), phone: z.string().trim().regex(/^[6-9]\d{9}$/).optional() })), auth.updateMe);
router.post('/change-password', requireAuth, validate(z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8).max(128) })), auth.changePassword);

export default router;

import { Router } from 'express';
import rateLimit from './rateLimit.js';
import { submitContact } from '../controllers/contactController.js';
import { validate } from '../middleware/validate.js';
import { contactSchema } from '../validators/schemas.js';

const router = Router();
router.post('/', rateLimit({ windowMs: 60 * 60 * 1000, max: 10, message: 'Too many messages. Please try again later.' }), validate(contactSchema), submitContact);

export default router;

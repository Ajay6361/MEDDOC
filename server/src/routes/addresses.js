import { Router } from 'express';
import * as addr from '../controllers/addressController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { addressSchema } from '../validators/schemas.js';
import { z } from 'zod';

const router = Router();
router.use(requireAuth);
router.get('/', addr.listAddresses);
router.post('/', validate(addressSchema), addr.addAddress);
router.put('/:id', validate(addressSchema.partial()), addr.updateAddress);
router.delete('/:id', addr.deleteAddress);

export default router;

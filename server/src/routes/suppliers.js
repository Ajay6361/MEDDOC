import { Router } from 'express';
import * as supp from '../controllers/supplierController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const staff = requireRole('admin', 'pharmacist');
const adminOnly = requireRole('admin');

router.use(requireAuth, staff);

router.get('/', supp.listSuppliers);
router.get('/:id', supp.getSupplier);
router.post('/', adminOnly, supp.createSupplier);
router.patch('/:id', adminOnly, supp.updateSupplier);

export default router;

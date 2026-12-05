import { Router } from 'express';
import * as inv from '../controllers/inventoryController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();
const staff = requireRole('admin', 'pharmacist');

router.use(requireAuth, staff);

router.get('/', inv.getInventory);
router.get('/low-stock', inv.getLowStock);
router.get('/expiring', inv.getExpiring);

export default router;

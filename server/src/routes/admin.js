import { Router } from 'express';
import * as a from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  productInputSchema, productPatchSchema, stockAdjustSchema, orderStatusSchema, refundSchema, prescriptionReviewSchema, writeOffSchema,
} from '../validators/schemas.js';
import invoiceRoutes from './invoices.js';
import inventoryRoutes from './inventory.js';
import supplierRoutes from './suppliers.js';
import { z } from 'zod';
import * as bulk from '../controllers/bulkProductController.js';
import { bulkProductsSchema } from '../validators/bulkSchemas.js';
import { invoiceImageUpload } from '../middleware/upload.js';

const router = Router();
const staff = requireRole('admin', 'pharmacist');
const adminOnly = requireRole('admin');

const categorySchema = z.object({ name: z.string().trim().min(2).max(60), slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,60}$/) });
const customerStatus = z.object({ isActive: z.boolean() });
const contactStatus = z.object({ status: z.enum(['open', 'closed']) });

// Every route here requires a signed-in admin or pharmacist. Mutations below are narrowed further.
router.use(requireAuth, staff);
router.use('/invoices', adminOnly, invoiceRoutes);
router.use('/inventory', staff, inventoryRoutes);
router.use('/suppliers', staff, supplierRoutes);

router.get('/dashboard', a.dashboard);
router.get('/reports/sales', a.salesReport);

router.get('/orders', a.listOrders);
router.get('/orders/:id', a.getOrder);
router.patch('/orders/:id/status', validate(orderStatusSchema), a.updateOrderStatus);
router.post('/orders/:id/refund', adminOnly, validate(refundSchema), a.refundOrder);

router.get('/payments', a.listPayments);

router.get('/prescriptions', a.listPrescriptions);
router.patch('/prescriptions/:id/review', validate(prescriptionReviewSchema), a.reviewPrescription);

router.get('/products', a.listProducts);
router.post('/products', adminOnly, validate(productInputSchema), a.createProduct);
router.post('/products/bulk/scan-invoice', adminOnly, invoiceImageUpload, bulk.scanBulkInvoice);
router.post('/products/bulk', adminOnly, validate(bulkProductsSchema), bulk.bulkProducts);
router.patch('/products/:id', adminOnly, validate(productPatchSchema), a.updateProduct);
router.delete('/products/:id', adminOnly, a.archiveProduct);
router.delete('/products/:id/permanent', adminOnly, a.deleteProduct);
router.post('/products/:id/stock', adminOnly, validate(stockAdjustSchema), a.adjustStock);
router.get('/products/:id/movements', a.stockMovements);
router.get('/products/:id/batches', a.listBatches);
// Removing unwanted stock is routine for pharmacists too, so this is open to staff. Every removal is logged.
router.post('/products/:id/write-off', validate(writeOffSchema), a.writeOff);

router.get('/categories', a.listCategories);
router.post('/categories', adminOnly, validate(categorySchema), a.createCategory);
router.patch('/categories/:id', adminOnly, validate(categorySchema.partial()), a.updateCategory);

router.get('/customers', a.listCustomers);
router.patch('/customers/:id', adminOnly, validate(customerStatus), a.setCustomerActive);

router.get('/contacts', a.listContacts);
router.patch('/contacts/:id', validate(contactStatus), a.closeContact);

router.get('/audit', adminOnly, a.listAudit);

export default router;

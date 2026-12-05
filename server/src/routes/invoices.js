import { Router } from 'express';
import * as invoices from '../controllers/invoiceController.js';

// Invoice history is read-only. Invoices are no longer scanned or imported automatically.
const router = Router();
router.get('/', invoices.listInvoices);
router.get('/:id', invoices.getInvoice);
router.get('/:id/file', invoices.getInvoiceFile);

export default router;

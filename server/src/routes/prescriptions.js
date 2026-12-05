import { Router } from 'express';
import * as rx from '../controllers/prescriptionController.js';
import { requireAuth } from '../middleware/auth.js';
import { prescriptionUpload } from '../middleware/upload.js';

const router = Router();
router.use(requireAuth);
router.get('/', rx.listMyPrescriptions);
router.post('/', prescriptionUpload, rx.uploadPrescription);
router.get('/:id/file', rx.streamPrescriptionFile);

export default router;

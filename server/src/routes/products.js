import { Router } from 'express';
import * as productController from '../controllers/productController.js';

const router = Router();

// Literal routes go before /:slug so they are not treated as product slugs.
router.get('/brands', productController.brands);
router.get('/categories', productController.categories);
router.get('/', productController.list);
router.get('/:slug', productController.getOne);

export default router;

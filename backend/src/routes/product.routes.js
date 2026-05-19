import express from 'express';
import * as productController from '../controllers/product.controller.js';

const router = express.Router();

router.get('/', productController.getProducts);
router.get('/categories', productController.getCategories);
router.get('/:id', productController.getProductById);

export default router;

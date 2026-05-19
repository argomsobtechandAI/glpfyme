import express from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.post('/create', authMiddleware, paymentController.createOrder);
router.post('/webhook', paymentController.handleWebhook);

export default router;

import express from 'express';
import * as subController from '../controllers/subscription.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.get('/plans', subController.getPlans);
router.post('/subscribe', authMiddleware, subController.subscribe);
router.get('/verify', subController.verifyPayment);

export default router;

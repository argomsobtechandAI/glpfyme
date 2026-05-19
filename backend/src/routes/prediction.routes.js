import express from 'express';
import * as predictionController from '../controllers/prediction.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.get('/summary', authMiddleware, predictionController.getHealthSummary);
router.get('/trends', authMiddleware, predictionController.getTrends);

export default router;

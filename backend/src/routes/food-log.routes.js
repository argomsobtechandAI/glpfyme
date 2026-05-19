import express from 'express';
import * as foodLogController from '../controllers/food-log.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/analyze', upload.single('food_photo'), foodLogController.analyzeFood);
router.post('/', foodLogController.createFoodLog);
router.get('/', foodLogController.getMyLogs);
router.get('/summary/today', foodLogController.getDailySummary);

export default router;

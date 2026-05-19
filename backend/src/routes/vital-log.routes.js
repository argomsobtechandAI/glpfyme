import express from 'express';
import * as vitalLogController from '../controllers/vital-log.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/water', vitalLogController.logHydration);
router.post('/weight', vitalLogController.logWeight);
router.get('/weight-history', vitalLogController.getWeightHistory);
router.post('/sleep', vitalLogController.logSleep);
router.post('/steps', vitalLogController.logSteps);
router.get('/summary/today', vitalLogController.getDailyVitalsSummary);
router.get('/history', vitalLogController.getVitalsHistory);

export default router;

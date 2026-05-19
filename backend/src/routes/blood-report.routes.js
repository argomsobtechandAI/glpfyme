import express from 'express';
import * as bloodReportController from '../controllers/blood-report.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/upload.middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/analyze', upload.single('report'), bloodReportController.analyzeReport);
router.post('/confirm', bloodReportController.confirmReport);
router.get('/my', bloodReportController.getMyReports);
router.delete('/my/:reportId', bloodReportController.deleteReport);
router.get('/my/eligibility', bloodReportController.getEligibility);
router.get('/my/metrics-history', bloodReportController.getHealthMetricsHistory);

export default router;

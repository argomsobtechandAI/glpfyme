import express from 'express';
import * as certController from '../controllers/certification.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/courses', certController.getCourses);
router.post('/progress', certController.updateProgress);
router.post('/quiz/take', certController.takeQuiz);
router.get('/my-certificates', certController.getMyCertificates);

export default router;

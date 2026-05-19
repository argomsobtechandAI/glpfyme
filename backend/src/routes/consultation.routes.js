import express from 'express';
import * as consultationController from '../controllers/consultation.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/slots', consultationController.getSlots);
router.post('/book', consultationController.bookConsultation);
router.get('/my', consultationController.getMyConsultations);
router.get('/:consultationId/join', consultationController.joinSession);

export default router;

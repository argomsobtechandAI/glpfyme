import express from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';
import { registerSchema, loginSchema, otpSendSchema, otpVerifySchema } from '../validators/auth.validator.js';

const router = express.Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/logout', authMiddleware, authController.logout);
router.post('/otp/send', validate(otpSendSchema), authController.sendOTP);
router.post('/otp/verify', validate(otpVerifySchema), authController.verifyOTP);
router.delete('/account', authMiddleware, authController.deleteAccount);

export default router;

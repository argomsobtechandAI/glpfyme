import express from 'express';
import * as userController from '../controllers/user.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { validate } from '../middlewares/validator.middleware.js';
import { updateMeSchema, healthProfileSchema, addressSchema } from '../validators/user.validator.js';

const router = express.Router();

// All user routes require authentication
router.use(authMiddleware);

router.get('/me', userController.getMe);
router.put('/me', validate(updateMeSchema), userController.updateMe);
router.put('/me/health', validate(healthProfileSchema), userController.updateHealthProfile);
router.get('/me/health', userController.getMe); // Using getMe since health profile is merged with profile
router.get('/me/weight-logs', userController.getWeightLogs);
router.put('/me/onboarding-complete', userController.completeOnboarding);

router.get('/me/addresses', userController.getAddresses);
router.post('/me/addresses', validate(addressSchema), userController.addAddress);
router.put('/me/addresses/:id', validate(addressSchema), userController.updateAddress);
router.delete('/me/addresses/:id', userController.deleteAddress);

export default router;

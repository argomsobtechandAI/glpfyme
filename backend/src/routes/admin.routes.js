import express from 'express';
import * as adminController from '../controllers/admin.controller.js';
import * as notificationController from '../controllers/notification.controller.js';
import { authMiddleware, adminMiddleware, consultantMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

// Apply authMiddleware globally to all administrative routes
router.use(authMiddleware);

// ==========================================
// 1. CLINICAL & TELEHEALTH ROUTES
// Accessible by: Admins, Super Admins, and Clinical Specialists (Nutritionist, Doctor, etc.)
// ==========================================

router.get('/stats', consultantMiddleware, adminController.getDashboardStats);
router.get('/patients', consultantMiddleware, adminController.getAllPatients);
router.get('/patients/:id', consultantMiddleware, adminController.getPatientDetail);
router.get('/patients/:id/projections', consultantMiddleware, adminController.getPatientProjections);
router.put('/patients/:id/clinical', consultantMiddleware, adminController.updatePatientClinicalInfo);

// Blood Report Management
router.get('/reports', consultantMiddleware, adminController.getAllReports);
router.put('/reports/:id', consultantMiddleware, adminController.updateReportAnalysis);

// Consultation & Booking Slots
router.get('/consultations', consultantMiddleware, adminController.getAllConsultations);
router.get('/consultations/slots', consultantMiddleware, adminController.getSlots);
router.put('/consultations/:id', consultantMiddleware, adminController.updateConsultation);
router.post('/consultations/slots', consultantMiddleware, adminController.createSlot);
router.delete('/consultations/slots/:id', consultantMiddleware, adminController.deleteSlot);

// Notifications Hub
router.get('/notifications', consultantMiddleware, notificationController.getNotifications);
router.put('/notifications/:id/read', consultantMiddleware, notificationController.markAsRead);
router.post('/notifications', consultantMiddleware, notificationController.createNotification);

// Settings
router.get('/settings', consultantMiddleware, adminController.getSettings);
router.put('/settings', consultantMiddleware, adminController.updateSettings);
router.put('/settings/password', consultantMiddleware, adminController.updatePassword);


// ==========================================
// 2. STRICT ADMINISTRATOR-ONLY ROUTES
// Accessible by: Admins and Super Admins only
// ==========================================

// Patient & Specialist Account Provisioning
router.post('/patients', adminMiddleware, adminController.createPatient);
router.get('/consultants', adminMiddleware, adminController.getAllConsultants);
router.post('/consultants', adminMiddleware, adminController.createConsultant);

// Financials & Core Analytics
router.get('/financials', adminMiddleware, adminController.getFinancials);
router.get('/analytics', adminMiddleware, adminController.getAnalytics);

// Product & Category E-commerce Management
router.get('/products', adminMiddleware, adminController.getAllProducts);
router.get('/products/categories', adminMiddleware, adminController.getAllCategories);
router.post('/products', adminMiddleware, adminController.createProduct);
router.put('/products/:id', adminMiddleware, adminController.updateProduct);
router.delete('/products/:id', adminMiddleware, adminController.deleteProduct);

// Medical Academy & Certifications Management
router.post('/courses', adminMiddleware, adminController.createCourse);
router.post('/modules', adminMiddleware, adminController.createModule);
router.get('/quiz-results', adminMiddleware, adminController.getAllQuizResults);

export default router;

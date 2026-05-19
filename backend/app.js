import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { errorHandler } from './src/middlewares/error.middleware.js';
import authRoutes from './src/routes/auth.routes.js';
import userRoutes from './src/routes/user.routes.js';
import bloodReportRoutes from './src/routes/blood-report.routes.js';
import foodLogRoutes from './src/routes/food-log.routes.js';
import subscriptionRoutes from './src/routes/subscription.routes.js';
import consultationRoutes from './src/routes/consultation.routes.js';
import productRoutes from './src/routes/product.routes.js';
import cartRoutes from './src/routes/cart.routes.js';
import orderRoutes from './src/routes/order.routes.js';
import certificationRoutes from './src/routes/certification.routes.js';
import adminRoutes from './src/routes/admin.routes.js';
import predictionRoutes from './src/routes/prediction.routes.js';
import paymentRoutes from './src/routes/payment.routes.js';
import vitalLogRoutes from './src/routes/vital-log.routes.js';

dotenv.config();

import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure public directories exist for uploads in the sibling public folder
const uploadRoot = path.join(__dirname, '../public');
const photosDir = path.join(uploadRoot, 'photos');
const reportsDir = path.join(uploadRoot, 'reports');
if (!fs.existsSync(photosDir)) {
  fs.mkdirSync(photosDir, { recursive: true });
}
if (!fs.existsSync(reportsDir)) {
  fs.mkdirSync(reportsDir, { recursive: true });
}

const app = express();

// Middlewares
app.use(cors({
  origin: (origin, callback) => {
    // Accept all requests by echoing back the origin dynamically.
    // This allows credentials support (Authorization headers, cookies) for both local development and hosted domains.
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin']
}));
app.use(helmet());
app.use(express.json({
  verify: (req, res, buf) => {
    if (req.originalUrl.includes('/api/payments/webhook')) {
      req.rawBody = buf.toString();
    }
  }
}));
app.use(express.urlencoded({ extended: true }));
// Custom Morgan Token for User Identity
morgan.token('user', (req) => {
  return req.user ? req.user.email : 'GUEST';
});

// Custom Morgan Token for local YYYY-MM-DD HH:mm:ss Timestamp
morgan.token('timestamp', () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
});

app.use(morgan('[:timestamp] [:user] :method :url :status :response-time ms - :res[content-length]'));
app.use('/photos', express.static(path.join(__dirname, '../public/photos')));
app.use('/reports', express.static(path.join(__dirname, '../public/reports')));
app.use('/public', express.static(path.join(__dirname, '../public')));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/blood-reports', bloodReportRoutes);
app.use('/api/food-logs', foodLogRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/certifications', certificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/prediction', predictionRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/vitals', vitalLogRoutes);

// Error handler
app.use(errorHandler);

export default app;

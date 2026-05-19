import { configureStore } from '@reduxjs/toolkit';
import adminReducer from './slices/adminSlice';
import patientsReducer from './slices/patientsSlice';
import consultationsReducer from './slices/consultationsSlice';
import productsReducer from './slices/productsSlice';
import reportsReducer from './slices/reportsSlice';
import paymentsReducer from './slices/paymentsSlice';
import certificationsReducer from './slices/certificationsSlice';

export const store = configureStore({
  reducer: {
    admin: adminReducer,
    patients: patientsReducer,
    consultations: consultationsReducer,
    products: productsReducer,
    reports: reportsReducer,
    payments: paymentsReducer,
    certifications: certificationsReducer,
  }
});

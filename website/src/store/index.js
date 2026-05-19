import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import vitalsReducer from './slices/vitalsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    vitals: vitalsReducer,
  },
});

export default store;

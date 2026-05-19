import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://vc.glpfyme.com';

const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically inject session authentication tokens into every outgoing query
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('glpfyme_patient_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const api = {
  // Authentication Actions
  auth: {
    login: async (email, password) => {
      const response = await apiClient.post('/auth/login', { email, password });
      return response.data;
    },
    register: async (email, password, firstName, lastName, phone) => {
      const response = await apiClient.post('/auth/register', { email, password, firstName, lastName, phone });
      return response.data;
    },
    logout: async () => {
      const response = await apiClient.post('/auth/logout');
      return response.data;
    },
  },

  // Telemetry logs
  vitals: {
    getTodaySummary: async () => {
      const response = await apiClient.get('/vitals/summary/today');
      return response.data;
    },
    getHistory: async () => {
      const response = await apiClient.get('/vitals/history');
      return response.data;
    },
    getWeightHistory: async () => {
      const response = await apiClient.get('/vitals/weight-history');
      return response.data;
    },
    logWater: async (amountLiters) => {
      const response = await apiClient.post('/vitals/water', { amount: amountLiters });
      return response.data;
    },
    logWeight: async (weightKg) => {
      const response = await apiClient.post('/vitals/weight', { weight: weightKg });
      return response.data;
    },
    logSleep: async (hours, quality = 'good') => {
      const response = await apiClient.post('/vitals/sleep', { hours, quality });
      return response.data;
    },
    logSteps: async (steps) => {
      const response = await apiClient.post('/vitals/steps', { steps });
      return response.data;
    },
  },

  // Visual AI Food Logging
  food: {
    getMyLogs: async () => {
      const response = await apiClient.get('/food-logs');
      return response.data;
    },
    analyze: async (formData) => {
      const response = await apiClient.post('/food-logs/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
    logMeal: async (mealData) => {
      const response = await apiClient.post('/food-logs', mealData);
      return response.data;
    },
  },

  // Virtual Clinic Consultations
  consultations: {
    getSlots: async () => {
      const response = await apiClient.get('/consultations/slots');
      return response.data;
    },
    getMyBookings: async () => {
      const response = await apiClient.get('/consultations/my');
      return response.data;
    },
    book: async (slotId, notes) => {
      const response = await apiClient.post('/consultations/book', { slotId, notes });
      return response.data;
    },
    join: async (consultationId) => {
      const response = await apiClient.get(`/consultations/${consultationId}/join`);
      return response.data;
    },
  },

  // Patient Profile Actions
  user: {
    updateProfile: async (updates) => {
      const response = await apiClient.put('/users/me', updates);
      return response.data;
    },
    getProfile: async () => {
      const response = await apiClient.get('/users/me');
      return response.data;
    },
  },

  // Biomarker diagnostics
  bloodReports: {
    getMetricsHistory: async () => {
      const response = await apiClient.get('/blood-reports/my/metrics-history');
      return response.data;
    },
    analyze: async (file) => {
      const formData = new FormData();
      formData.append('report', file);
      const response = await apiClient.post('/blood-reports/analyze', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    },
    confirm: async (analysisResult, fileUrl) => {
      const response = await apiClient.post('/blood-reports/confirm', { analysisResult, fileUrl });
      return response.data;
    },
  },
};

export default api;

import axios from 'axios';
import { API_URL } from '../constants/config';

export const userService = {
  getProfile: async (token) => {
    try {
      const response = await axios.get(`${API_URL}/users/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateProfile: async (token, updates) => {
    try {
      const response = await axios.put(`${API_URL}/users/me`, updates, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateHealthProfile: async (token, updates) => {
    try {
      const response = await axios.put(`${API_URL}/users/me/health`, updates, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  completeOnboarding: async (token) => {
    try {
      const response = await axios.put(`${API_URL}/users/me/onboarding-complete`, {}, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getWeightLogs: async (token) => {
    try {
      const response = await axios.get(`${API_URL}/users/me/weight-logs`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getHealthMetricsHistory: async (token) => {
    try {
      const response = await axios.get(`${API_URL}/blood-reports/my/metrics-history`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  getMyReports: async (token) => {
    try {
      const response = await axios.get(`${API_URL}/blood-reports/my`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  deleteReport: async (token, reportId) => {
    try {
      const response = await axios.delete(`${API_URL}/blood-reports/my/${reportId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateDailySteps: async (token, steps) => {
    try {
      const response = await axios.post(`${API_URL}/vitals/steps`, { steps }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  updateDailySleep: async (token, hours, quality = 'Good') => {
    try {
      const response = await axios.post(`${API_URL}/vitals/sleep`, { hours, quality }, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

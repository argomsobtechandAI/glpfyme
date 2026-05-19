import axios from 'axios';
import { API_URL } from '../constants/config';

console.log('[DEBUG] Initializing authService Axios Client with baseURL:', API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout to prevent infinite spinning
});

export const authService = {
  login: async (email, password) => {
    console.log('[DEBUG] authService.login called! Requesting POST to:', `${API_URL}/auth/login`, 'for email:', email);
    try {
      const response = await api.post('/auth/login', { email, password });
      console.log('[DEBUG] authService.login success:', response.status, response.data);
      return response.data;
    } catch (error) {
      console.log('[DEBUG] authService.login FAILED!', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        data: error.response?.data
      });
      throw error;
    }
  },
  register: async (userData) => {
    console.log('[DEBUG] authService.register called! Requesting POST to:', `${API_URL}/auth/register`, 'with:', userData);
    try {
      const response = await api.post('/auth/register', userData);
      console.log('[DEBUG] authService.register success:', response.status, response.data);
      return response.data;
    } catch (error) {
      console.log('[DEBUG] authService.register FAILED!', {
        message: error.message,
        code: error.code,
        status: error.response?.status,
        data: error.response?.data
      });
      throw error;
    }
  },
  getEligibility: async (token) => {
    console.log('[DEBUG] authService.getEligibility called');
    const response = await api.get('/blood-reports/my/eligibility', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  },
  deleteAccount: async (token) => {
    console.log('[DEBUG] authService.deleteAccount called');
    const response = await api.delete('/auth/account', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  }
};

export default api;

import axios from 'axios';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL}/api`,
});

// Add a request interceptor to add the auth token to every request
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const errorMessage = error.response?.data?.message || 'A clinical system error occurred. Please try again.';

    if (status === 401) {
      // Session Expired - Graceful Logout
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login?error=session_expired';
      }
    } else if (status === 403) {
      console.error('Access Denied: You do not have permission for this action.');
    } else if (status >= 500) {
      console.error('Critical Server Error:', errorMessage);
    }

    return Promise.reject(error);
  }
);

export default api;

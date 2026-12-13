import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const axiosClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Response interceptor: Unwrap standard API response envelope & handle auth expirations
axiosClient.interceptors.response.use(
  (response) => {
    // Backend standard structure: { success, message, data }
    return response.data;
  },
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected network error occurred';

    if (error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('circlechat:unauthorized'));
    }

    return Promise.reject(new Error(message));
  }
);

export default axiosClient;

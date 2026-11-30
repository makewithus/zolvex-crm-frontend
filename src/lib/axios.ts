import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response Interceptor
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      const isOnLoginPage = window.location.pathname === '/login';
      const hasSession = !!localStorage.getItem('token');

      if (!isLoginRequest && !isOnLoginPage && hasSession) {
        console.warn('Unauthorized. Redirecting to login...');
        ['token', 'userRole', 'userId', 'userName', 'userCityId', 'crm_last_activity'].forEach((key) =>
          localStorage.removeItem(key)
        );
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

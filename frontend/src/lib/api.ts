import axios from 'axios';

// Smart baseURL determination:
let rawApiUrl = (import.meta.env.VITE_API_URL || '').trim();
if (rawApiUrl && !rawApiUrl.startsWith('http://') && !rawApiUrl.startsWith('https://')) {
  rawApiUrl = `https://${rawApiUrl}`;
}

const api = axios.create({
  baseURL: rawApiUrl,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0'
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hireflow_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Redirect to login if /api/auth/me or any protected HireFlow route reports an invalid/expired JWT token.
    // Never hijack login/register forms or third-party service errors (like Brevo 401).
    const requestUrl = err.config?.url || '';
    const detail = err.response?.data?.detail;
    const isLoginOrRegister = requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register');
    const isAuthVerify = requestUrl.includes('/api/auth/me');
    const isSessionExpired =
      detail === 'Invalid or expired token' ||
      detail === 'User session expired. Please sign in.' ||
      detail === 'Not authenticated';

    if (err.response?.status === 401 && !isLoginOrRegister && (isAuthVerify || isSessionExpired)) {
      localStorage.removeItem('hireflow_token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;

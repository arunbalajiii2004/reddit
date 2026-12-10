import axios from 'axios';

export const api = axios.create({ baseURL: '/api', timeout: 15000 });

// Interceptor: attach the login token to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// An expired token logs the user out everywhere (AuthContext listens for this event).
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('token') && !err.config?.url?.startsWith('/auth/')) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject(err);
  },
);

export function errorMessage(err) {
  if (err?.response?.data?.error) return err.response.data.error;
  if (err?.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (!err?.response) return "Can't reach the server. Is the API running?";
  return 'Something went wrong. Please try again.';
}

import axios from 'axios';

export const SERVER_URL = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000';
const TOKEN_KEY = 'chatapp.token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

const api = axios.create({ baseURL: `${SERVER_URL}/api/chat` });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Called when the server rejects our token, so the app can sign out. Set by AuthProvider. */
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute = /\/user\/(login|register)$/.test(error.config?.url || '');
    if (error.response?.status === 401 && !isAuthRoute) onUnauthorized();
    return Promise.reject(error);
  },
);

/** The server's own explanation when there is one, otherwise a plain description of what failed. */
export const errorMessage = (error) => {
  const data = error?.response?.data;
  if (data?.error) return capitalise(data.error.replace(/"/g, ''));
  if (data?.message) return data.message;
  if (error?.request && !error?.response) return "Can't reach the server. Check that it's running and try again.";
  return error?.message || 'Something went wrong';
};

const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export default api;

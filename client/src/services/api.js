import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cr_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
// An expired/invalid token logs the user out everywhere.
api.interceptors.response.use((r) => r, (error) => {
  if (error.response?.status === 401 && localStorage.getItem('cr_token')) {
    localStorage.removeItem('cr_token');
    window.dispatchEvent(new Event('cr:logout'));
  }
  return Promise.reject(error);
});

export const errMsg = (e) => e.response?.data?.message || 'Could not reach the server. Check your connection and try again.';
export const media = (url) => (!url ? null : url.startsWith('http') ? url : (import.meta.env.VITE_ASSET_URL || '') + url);
export default api;

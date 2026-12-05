import axios from 'axios';

// Same-origin in development (Vite proxies /api). The auth token is an httpOnly cookie, so JavaScript never reads it.
const http = axios.create({ baseURL: '/api', timeout: 20000, withCredentials: true });

// Turns axios errors into plain Errors that carry the server's message and any field details.
http.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    const message = err.response?.data?.message
      || (status === 429 ? 'Too many requests. Please wait a moment.' : 'Something went wrong. Please check your connection and try again.');
    const e = new Error(message);
    e.status = status;
    e.details = err.response?.data?.details;
    return Promise.reject(e);
  }
);

export default http;

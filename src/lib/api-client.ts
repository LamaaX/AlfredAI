import axios from 'axios';

/**
 * Pre-configured Axios instance pointing at Next.js /api routes.
 * The FastAPI Python backend is proxied through Next.js rewrites.
 */
export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 30_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('[API Error]', error?.response?.data ?? error.message);
    return Promise.reject(error);
  },
);

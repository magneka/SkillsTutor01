import axios from 'axios';

const http = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API error', error?.response?.status, error?.config?.url);
    return Promise.reject(error);
  }
);

export default http;

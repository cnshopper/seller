import axios from 'axios';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/merchant-portal/v1',
  timeout: 30000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('cn_seller_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (res) => {
    const body = res.data;
    if (body && typeof body.ret !== 'undefined' && body.ret !== 1) {
      return Promise.reject(new Error(body.msg || 'Request failed'));
    }
    return body;
  },
  (err) => {
    const msg = err.response?.data?.msg || err.message || 'Network error';
    if (err.response?.status === 401) {
      localStorage.removeItem('cn_seller_token');
      if (!location.pathname.includes('/login')) {
        location.href = '/cn-seller/login';
      }
    }
    return Promise.reject(new Error(msg));
  }
);

export default http;

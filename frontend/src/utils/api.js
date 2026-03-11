import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tms_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('tms_token');
      localStorage.removeItem('tms_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  getUsers: () => api.get('/auth/users'),
  createUser: (data) => api.post('/auth/users', data),
  updateUser: (id, data) => api.put(`/auth/users/${id}`, data),
  deleteUser: (id) => api.delete(`/auth/users/${id}`)
};

export const vehiclesAPI = {
  register: (data) => api.post('/vehicles/register', data),
  getAll: (params) => api.get('/vehicles', { params }),
  getById: (id) => api.get(`/vehicles/${id}`),
  getQR: (id) => api.get(`/vehicles/${id}/qr`),
  update: (id, data) => api.put(`/vehicles/${id}`, data),
  delete: (id) => api.delete(`/vehicles/${id}`)
};

export const scanAPI = {
  entry: (qr_data) => api.post('/scan/scan-entry', { qr_data }),
  exit: (qr_data) => api.post('/scan/scan-exit', { qr_data }),
  status: (vehicle_number) => api.get(`/scan/status/${vehicle_number}`)
};

export const reportsAPI = {
  getSummary: (params) => api.get('/reports', { params }),
  getLogs: (params) => api.get('/reports/logs', { params })
};

export default api;
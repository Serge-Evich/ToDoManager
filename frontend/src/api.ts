import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authAPI = {
  googleCallback: (code: string) => api.post('/auth/google/callback', { code }),
  githubCallback: (code: string) => api.post('/auth/github/callback', { code }),
  getUser: () => api.get('/auth/user'),
  logout: () => api.post('/auth/logout'),
};

export const listAPI = {
  getAll: () => api.get('/lists'),
  create: (title: string) => api.post('/lists', { title }),
  update: (id: string, title: string) => api.patch(`/lists/${id}`, { title }),
  delete: (id: string) => api.delete(`/lists/${id}`),
};

export const taskAPI = {
  getByList: (listId: string, filters?: any) =>
    api.get('/tasks', { params: { listId, ...filters } }),
  create: (listId: string, data: any) =>
    api.post('/tasks', { listId, ...data }),
  update: (id: string, data: any) => api.patch(`/tasks/${id}`, data),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

export const getWsUrl = () => {
  const wsUrl = import.meta.env.VITE_WS_URL || 'ws://localhost:3001/ws';
  const token = localStorage.getItem('token');
  return `${wsUrl}?token=${token}`;
};

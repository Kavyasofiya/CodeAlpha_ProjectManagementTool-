import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data: { email: string; password: string; name: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
};

export const projectAPI = {
  create: (data: { name: string; description?: string }) =>
    api.post('/projects', data),
  getAll: () => api.get('/projects'),
  getById: (id: number) => api.get(`/projects/${id}`),
  update: (id: number, data: { name?: string; description?: string }) =>
    api.put(`/projects/${id}`, data),
  delete: (id: number) => api.delete(`/projects/${id}`),
  addMember: (id: number, email: string) =>
    api.post(`/projects/${id}/members`, { email }),
};

export const taskAPI = {
  create: (data: {
    board_id: number;
    title: string;
    description?: string;
    assigned_to?: number;
    priority?: string;
    due_date?: string;
  }) => api.post('/tasks', data),
  getByBoard: (boardId: number) => api.get(`/tasks/board/${boardId}`),
  getById: (id: number) => api.get(`/tasks/${id}`),
  update: (id: number, data: Partial<{
    title: string;
    description: string;
    assigned_to: number;
    status: string;
    priority: string;
    due_date: string;
    board_id: number;
  }>) => api.put(`/tasks/${id}`, data),
  updateOrder: (tasks: Array<{ id: number; board_id: number; order_index: number }>) =>
    api.put('/tasks/order', { tasks }),
  delete: (id: number) => api.delete(`/tasks/${id}`),
};

export const commentAPI = {
  create: (data: { task_id: number; content: string }) =>
    api.post('/comments', data),
  getByTask: (taskId: number) => api.get(`/comments/task/${taskId}`),
  delete: (id: number) => api.delete(`/comments/${id}`),
};

export const notificationAPI = {
  getAll: () => api.get('/notifications'),
  markAsRead: (id: number) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
};

export default api;

import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface User {
  id: number;
  username: string;
  email: string | null;
  created_at: string;
}

export interface Video {
  id: number;
  url: string | null;
  file_path: string | null;
  type: 'youtube' | 'upload';
  title: string | null;
  duration: number | null;
  created_at: string;
}

export interface Session {
  id: number;
  unique_id: string;
  host_id: number | null;
  video_id: number | null;
  current_time: number;
  is_playing: boolean;
  created_at: string;
  updated_at: string;
  video: Video;
}

export const usersApi = {
  create: (data: { username: string; email?: string }) =>
    api.post<User>('/users', data),
  getAll: () => api.get<User[]>('/users'),
  getById: (id: number) => api.get<User>(`/users/${id}`),
};

export const videosApi = {
  create: (data: FormData) => api.post<Video>('/videos', data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getAll: () => api.get<Video[]>('/videos'),
  getById: (id: number) => api.get<Video>(`/videos/${id}`),
};

export const sessionsApi = {
  create: (data: { host_id?: number; video_id: number }) =>
    api.post<Session>('/sessions', data),
  getByUniqueId: (uniqueId: string) =>
    api.get<Session>(`/sessions/${uniqueId}`),
  join: (uniqueId: string, data?: { user_id?: number }) =>
    api.post(`/sessions/${uniqueId}/join`, data),
  updateState: (uniqueId: string, data: { current_time?: number; is_playing?: boolean }) =>
    api.patch(`/sessions/${uniqueId}/state`, data),
};

export default api;


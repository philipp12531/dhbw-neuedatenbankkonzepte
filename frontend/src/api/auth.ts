import api from './client';
import { AuthResponse, User } from '../types';

export const authApi = {
  register: async (
    username: string,
    email: string,
    password: string
  ): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', {
      username,
      email,
      password,
    });
    return response.data.data;
  },

  login: async (usernameOrEmail: string, password: string): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', {
      usernameOrEmail,
      password,
    });
    return response.data.data;
  },

  refresh: async (refreshToken: string): Promise<{ accessToken: string }> => {
    const response = await api.post('/auth/refresh', {
      refreshToken,
    });
    return response.data.data;
  },

  logout: async (refreshToken: string): Promise<void> => {
    await api.post('/auth/logout', {
      refreshToken,
    });
  },

  getMe: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data.data.user;
  },
};


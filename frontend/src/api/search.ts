import api from './client';
import { User, Message } from '../types';

export const searchApi = {
  searchUsers: async (query: string): Promise<User[]> => {
    const response = await api.get('/search/users', { params: { q: query } });
    return response.data.data.users;
  },

  searchMessages: async (query: string): Promise<Message[]> => {
    const response = await api.get('/search/messages', { params: { q: query } });
    return response.data.data.messages;
  },
};


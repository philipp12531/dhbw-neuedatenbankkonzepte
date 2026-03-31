import api from './client';
import { Conversation } from '../types';

export const conversationApi = {
  getConversations: async (archived?: boolean): Promise<Conversation[]> => {
    const params = archived !== undefined ? { archived: archived.toString() } : {};
    const response = await api.get('/conversations', { params });
    return response.data.data.conversations;
  },

  createDirectConversation: async (userId: string): Promise<Conversation> => {
    const response = await api.post('/conversations/direct', { userId });
    return response.data.data.conversation;
  },

  createGroup: async (
    title: string,
    memberIds: string[],
    description?: string
  ): Promise<Conversation> => {
    const response = await api.post('/conversations/group', { title, memberIds, description });
    return response.data.data.conversation;
  },

  updateGroup: async (
    conversationId: string,
    data: { title?: string; description?: string; imageUrl?: string }
  ): Promise<Conversation> => {
    const response = await api.patch(`/conversations/${conversationId}`, data);
    return response.data.data.conversation;
  },

  archiveConversation: async (conversationId: string): Promise<void> => {
    await api.post(`/conversations/${conversationId}/archive`);
  },

  unarchiveConversation: async (conversationId: string): Promise<void> => {
    await api.post(`/conversations/${conversationId}/unarchive`);
  },

  addMember: async (conversationId: string, userId: string): Promise<Conversation> => {
    const response = await api.post(`/conversations/${conversationId}/members`, { userId });
    return response.data.data.conversation;
  },

  removeMember: async (conversationId: string, userId: string): Promise<Conversation> => {
    const response = await api.delete(`/conversations/${conversationId}/members/${userId}`);
    return response.data.data.conversation;
  },

  promoteToAdmin: async (conversationId: string, userId: string): Promise<Conversation> => {
    const response = await api.post(`/conversations/${conversationId}/admins/${userId}`);
    return response.data.data.conversation;
  },

  demoteFromAdmin: async (conversationId: string, userId: string): Promise<Conversation> => {
    const response = await api.delete(`/conversations/${conversationId}/admins/${userId}`);
    return response.data.data.conversation;
  },

  leaveGroup: async (conversationId: string): Promise<Conversation> => {
    const response = await api.delete(`/conversations/${conversationId}/leave`);
    return response.data.data.conversation;
  },

};


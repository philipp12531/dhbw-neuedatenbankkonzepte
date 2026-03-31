import api from './client';
import { Message, MessageContent } from '../types';

export const messageApi = {
  getMessages: async (
    conversationId: string,
  ): Promise<Message[]> => {
    const response = await api.get(`/messages/byConversation/${conversationId}`);
    return response.data.data.messages;
  },

  editMessage: async (messageId: string, content: MessageContent): Promise<Message> => {
    const response = await api.patch(`/messages/${messageId}`, { content });
    return response.data.data.message;
  },
};


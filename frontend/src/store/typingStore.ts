import { create } from 'zustand';

interface TypingState {
  typingByConversation: Record<string, string[]>;
  setTyping: (conversationId: string, userId: string) => void;
  clearTyping: (conversationId: string, userId: string) => void;
  clearConversationTyping: (conversationId: string) => void;
}

export const useTypingStore = create<TypingState>((set) => ({
  typingByConversation: {},

  setTyping: (conversationId, userId) =>
    set((state) => {
      const existingUsers = state.typingByConversation[conversationId] || [];
      if (existingUsers.includes(userId)) {
        return state;
      }

      return {
        typingByConversation: {
          ...state.typingByConversation,
          [conversationId]: [...existingUsers, userId],
        },
      };
    }),

  clearTyping: (conversationId, userId) =>
    set((state) => {
      const existingUsers = state.typingByConversation[conversationId] || [];
      const updatedUsers = existingUsers.filter((id) => id !== userId);

      if (updatedUsers.length === 0) {
        const nextTypingByConversation = { ...state.typingByConversation };
        delete nextTypingByConversation[conversationId];
        return { typingByConversation: nextTypingByConversation };
      }

      return {
        typingByConversation: {
          ...state.typingByConversation,
          [conversationId]: updatedUsers,
        },
      };
    }),

  clearConversationTyping: (conversationId) =>
    set((state) => {
      if (!state.typingByConversation[conversationId])
        return state;

      const nextTypingByConversation = { ...state.typingByConversation };
      delete nextTypingByConversation[conversationId];
      return { typingByConversation: nextTypingByConversation };
    }),
}));


import { create } from 'zustand';
import { Message } from '../types';

interface MessageState {
  messages: Record<string, Message[]>;
  setMessages: (conversationId: string, messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateMessage: (message: Message) => void;
  updateMessageStatus: (conversationId: string, messageIds: string[], userId: string, status: 'delivered' | 'read') => void;
  prependMessages: (conversationId: string, messages: Message[]) => void;
  clearMessages: (conversationId: string) => void;
}

const loadMessagesFromStorage = (): Record<string, Message[]> => {
  if (typeof window === 'undefined') return {};
  try {
    const stored = localStorage.getItem('message-store');
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.state?.messages || {};
    }
  } catch (error) {
    console.error('Fehler beim Laden von Nachrichten aus Storage:', error);
  }
  return {};
};

const saveMessagesToStorage = (messages: Record<string, Message[]>) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      'message-store',
      JSON.stringify({
        state: {
          messages: Object.entries(messages).reduce(
            (acc, [key, msgs]) => {
              acc[key] = msgs.slice(-200);
              return acc;
            },
            {} as Record<string, Message[]>
          ),
        },
      })
    );
  } catch (error) {
    console.error('Fehler beim Speichern von Nachrichten:', error);
    try {
      localStorage.removeItem('message-store');
    } catch (e) {}
  }
};

export const useMessageStore = create<MessageState>((set) => ({
  messages: loadMessagesFromStorage(),

  setMessages: (conversationId, messages) =>
    set((state) => {
      const newState = { messages: { ...state.messages, [conversationId]: messages } };
      saveMessagesToStorage(newState.messages);
      return newState;
    }),

  addMessage: (message) =>
    set((state) => {
      const existing = state.messages[message.conversationId] || [];
      const existingIndex = existing.findIndex((m) => m._id === message._id);

      if (existingIndex !== -1) {
        const existingMsg = existing[existingIndex];
        const isNewer =
          message.editedAt && (!existingMsg.editedAt || new Date(message.editedAt) > new Date(existingMsg.editedAt)) ||
          message.statusByUser?.length > existingMsg.statusByUser?.length;

        if (isNewer) {
          console.log(`Update Nachricht: ${message._id}`);
          const updatedMessages = [...existing];
          updatedMessages[existingIndex] = message;
          const newState = {
            messages: {
              ...state.messages,
              [message.conversationId]: updatedMessages,
            },
          };
          saveMessagesToStorage(newState.messages);
          return newState;
        } else {
          return state;
        }
      }

      const newMessages = {
        messages: {
          ...state.messages,
          [message.conversationId]: [...existing, message],
        },
      };
      saveMessagesToStorage(newMessages.messages);
      return newMessages;
    }),

  updateMessage: (message) =>
    set((state) => {
      const existing = state.messages[message.conversationId] || [];
      const newMessages = {
        messages: {
          ...state.messages,
          [message.conversationId]: existing.map((m) => (m._id === message._id ? message : m)),
        },
      };
      saveMessagesToStorage(newMessages.messages);
      return newMessages;
    }),

  updateMessageStatus: (conversationId, messageIds, userId, status) =>
    set((state) => {
      const existing = state.messages[conversationId] || [];
      const newMessages = {
        messages: {
          ...state.messages,
          [conversationId]: existing.map((m) => {
            if (messageIds.includes(m._id)) {
              const updatedStatusByUser = m.statusByUser.map((s) =>
                s.userId === userId ? { ...s, status } : s
              );
              if (!updatedStatusByUser.some((s) => s.userId === userId)) {
                updatedStatusByUser.push({ userId, status, at: new Date().toISOString() });
              }
              return { ...m, statusByUser: updatedStatusByUser };
            }
            return m;
          }),
        },
      };
      saveMessagesToStorage(newMessages.messages);
      return newMessages;
    }),

  prependMessages: (conversationId, messages) =>
    set((state) => {
      const existing = state.messages[conversationId] || [];
      const newMessages = {
        messages: {
          ...state.messages,
          [conversationId]: [...messages, ...existing],
        },
      };
      saveMessagesToStorage(newMessages.messages);
      return newMessages;
    }),

  clearMessages: (conversationId) =>
    set((state) => {
      const newMessages = { ...state.messages };
      delete newMessages[conversationId];
      saveMessagesToStorage(newMessages);
      return { messages: newMessages };
    }),
}));


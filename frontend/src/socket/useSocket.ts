import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import { useMessageStore } from '../store/messageStore';
import { useOfflineQueueStore } from '../store/offlineQueueStore';
import { useTypingStore } from '../store/typingStore';
import { Message } from '../types';
import { conversationApi } from '../api/conversations';
import { messageApi } from '../api/messages';
import {useNotification} from "../context/NotificationContext.tsx";

let openConversations: Set<string> = new Set();
const createSyncAfterReconnect = (
    getConversations: () => Promise<any>,
    getMessages: (convId: string) => Promise<any>,
    setMessages: (convId: string, msgs: any[]) => void,
    showToast: (args: { message: string; type: 'error' | 'warning' | 'success' | 'info' }) => void
) => {
  return async (socket: Socket) => {

    try {
      console.log('Starte Reconnect-Sync...');
      if (openConversations.size > 0) {
        console.log(`Rejoin ${openConversations.size} Conversations`);
        openConversations.forEach((convId) => {
          socket.emit('conversation:join', convId);
        });
      }

      try {
        await getConversations();
        console.log('Conversations reloaded after reconnect');
      } catch (error) {
        showToast({
          message: 'Nachrichtensynchronisierung fehlgeschlagen. Bitte aktualisieren Sie die Seite.',
          type: 'error',
        });
      }

      if (openConversations.size > 0) {
        const firstConv = Array.from(openConversations)[0];
        try {
          const messages = await getMessages(firstConv);
          setMessages(firstConv, messages);
          console.log(`Nachrichten synchronisiert für ${firstConv}`);
        } catch (error) {
          console.error('Error syncing messages:', error);
        }
      }

      console.log('Reconnect-Sync komplett');
    } catch (error) {
      showToast({
        message: 'Nachrichtensynchronisierung fehlgeschlagen. Bitte aktualisieren Sie die Seite.',
        type: 'error',
      });
    }
  };
};

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const { accessToken, isAuthenticated, user } = useAuthStore();
  const { addMessage, updateMessage, updateMessageStatus } = useMessageStore();
  const { addToQueue, removeFromQueue, getQueue } = useOfflineQueueStore();
  const { setTyping, clearTyping } = useTypingStore();
  const { showToast } = useNotification();

  const connect = useCallback(() => {
    if (!isAuthenticated || !accessToken || socketRef.current?.connected)
      return;

    let socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';
    if (!import.meta.env.VITE_SOCKET_URL && typeof window !== 'undefined')
      socketUrl = `${window.location.protocol}//${window.location.hostname}:3000`;

    const socket = io(socketUrl, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    socket.on('connect', () => {
      console.log('Socket verbunden');

      if (openConversations.size > 0) {
        openConversations.forEach((convId) => {
          socket.emit('conversation:join', convId);
        });
      }

      const queue = getQueue();
      if (queue.length > 0) {
        console.log(`Verarbeite ${queue.length} wartende Nachrichten`);
        queue.forEach((queuedMsg) => {
          socket.emit('message:send', {
            conversationId: queuedMsg.conversationId,
            kind: queuedMsg.kind,
            content: queuedMsg.content,
            replyToMessageId: queuedMsg.replyToMessageId,
          });
          removeFromQueue(queuedMsg.id);
        });
      }
    });

    socket.on('reconnect', () => {
      console.log('Socket nach Trennung wiederverbunden');

      const syncFn = createSyncAfterReconnect(
        () => conversationApi.getConversations(),
        (convId) => messageApi.getMessages(convId),
        (convId, msgs) => {
          const { setMessages } = useMessageStore.getState();
          setMessages(convId, msgs);
        },
        showToast
      );
      syncFn(socket).then(() => {});
    });

    socket.on('reconnect_attempt', (attempt) => {
      console.log(`Reconnect-Versuch ${attempt}`);
    });

    socket.on('connect_error', (error) => {
      console.error('Socket-Verbindungsfehler:', error);
    });

    socket.on('message:new', (data: any) => {
      const message = data.message || data;
      console.log('Roh empfangene Nachricht TEST:', data);
      if (!message || !message._id) {
        console.warn('Invalid message received:', data);
        return;
      }
      console.log('Neue Nachricht empfangen:', message._id);
      addMessage(message);
    });

    socket.on('message:edited', (message: Message) => {
      updateMessage(message);
    });

    socket.on('message:status', (data: { conversationId: string; messageIds: string[]; userId: string; status: string }) => {
      updateMessageStatus(data.conversationId, data.messageIds, data.userId, data.status as 'delivered' | 'read');
    });

    socket.on('conversation:updated', (conversation) => {
      console.log('Unterhaltung aktualisiert:', conversation);
    });

    socket.on('conversation:unread-updated', (data: { conversationId: string; unreadByUser: Record<string, number> }) => {
      console.log('Unread counts aktualisiert:', data);
    });

    socket.on('typing:start', (data: { userId?: string; conversationId?: string }) => {
      if (!data?.userId || !data?.conversationId || data.userId === user?._id) {
        return;
      }
      setTyping(data.conversationId, data.userId);
    });

    socket.on('typing:stop', (data: { userId?: string; conversationId?: string }) => {
      if (!data?.userId || !data?.conversationId || data.userId === user?._id) {
        return;
      }
      clearTyping(data.conversationId, data.userId);
    });

    socket.on('error', (error: { message: string }) => {
      console.error('Socket-Fehler:', error.message);
    });

    socketRef.current = socket;
  }, [
    isAuthenticated,
    accessToken,
    user?._id,
    addMessage,
    updateMessage,
    updateMessageStatus,
    getQueue,
    removeFromQueue,
    setTyping,
    clearTyping,
    showToast,
  ]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  }, []);

  const sendMessage = useCallback(
    (conversationId: string, kind: 'text' | 'image', content: any, replyToMessageId?: string) => {
      if (socketRef.current?.connected) {
        socketRef.current.emit('message:send', {
          conversationId,
          kind,
          content,
          replyToMessageId,
        });
      } else {
        addToQueue({ conversationId, kind, content, replyToMessageId });
        showToast({
          message: 'Sie sind offline. Die Nachricht wird gesendet sobald Sie wieder online sind.',
          type: 'warning',
        })
      }
    },
    [addToQueue]
  );

  const joinConversation = useCallback((conversationId: string) => {
    openConversations.add(conversationId);
    if (socketRef.current?.connected) {
      socketRef.current.emit('conversation:join', conversationId);
      console.log(`Joined conversation: ${conversationId}`);
    }
  }, []);

  const markAsDelivered = useCallback((conversationId: string, messageIds: string[]) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('message:delivered', { conversationId, messageIds });
    }
  }, []);

  const markAsRead = useCallback((conversationId: string, messageIds: string[]) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('message:read', { conversationId, messageIds });
    }
  }, []);

  const startTyping = useCallback((conversationId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('typing:start', conversationId);
    }
  }, []);

  const stopTyping = useCallback((conversationId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('typing:stop', conversationId);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      connect();
    } else {
      disconnect();
    }

    return () => {
      disconnect();
    };
  }, [isAuthenticated, connect, disconnect]);

  return {
    socket: socketRef.current,
    isConnected: socketRef.current?.connected || false,
    sendMessage,
    joinConversation,
    markAsDelivered,
    markAsRead,
    startTyping,
    stopTyping,
  };
};


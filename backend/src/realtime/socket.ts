import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { Server as HttpServer } from 'http';
import { config } from '../utils/config';
import { logger } from '../utils/logger';
import { MessageService } from '../services/MessageService';
import { Conversation } from '../models/Conversation';
import { User } from '../models/User';

const messageService = new MessageService();
interface AuthSocket extends Socket {
  userId?: string;
}

type MessageStatus = 'delivered' | 'read';
const messageBatchWindowMs = Math.max(0, config.socket.messageBatchWindowMs);
const messageBatchMaxSize = Math.max(1, config.socket.messageBatchMaxSize);
const statusFlushWindowMs = Math.max(0, config.socket.statusFlushWindowMs);
const unreadDebounceMs = Math.max(50, config.socket.unreadDebounceMs);
const socketVerbose = config.logging.socketVerbose;
const socketLogger = logger.child({ scope: 'socket' });

const logSocketDebug = (message: string, data?: Record<string, unknown>) => {
  if (!socketVerbose) return;
  if (data) {
    socketLogger.debug(data, message);
    return;
  }
  socketLogger.debug(message);
};

export const initializeSocket = (httpServer: HttpServer) => {
  const io = new SocketServer(httpServer, {
    cors: {
      origin: config.cors.origin,
      credentials: true,
    },
  });

  const queuedMessagesByConversation = new Map<string, any[]>();
  const queuedMessageTimers = new Map<string, NodeJS.Timeout>();
  const queuedStatusMessageIds = new Map<string, Set<string>>();
  const queuedStatusTimers = new Map<string, NodeJS.Timeout>();
  const unreadUpdateTimers = new Map<string, NodeJS.Timeout>();

  const flushMessages = (conversationId: string) => {
    const messages = queuedMessagesByConversation.get(conversationId);
    if (!messages || messages.length === 0) return;

    queuedMessagesByConversation.delete(conversationId);
    const timer = queuedMessageTimers.get(conversationId);
    if (timer) {
      clearTimeout(timer);
      queuedMessageTimers.delete(conversationId);
    }

    for (const message of messages) {
      io.to(conversationId).emit('message:new', message);
    }

    logSocketDebug('Nachrichten-Batch gesendet', { conversationId, batchSize: messages.length });
  };

  const queueMessageBroadcast = (conversationId: string, message: any) => {
    if (messageBatchWindowMs === 0) {
      io.to(conversationId).emit('message:new', message);
      return;
    }

    const queue = queuedMessagesByConversation.get(conversationId) || [];
    queue.push(message);
    queuedMessagesByConversation.set(conversationId, queue);

    if (queue.length >= messageBatchMaxSize) {
      flushMessages(conversationId);
      return;
    }

    if (!queuedMessageTimers.has(conversationId)) {
      const timer = setTimeout(() => {
        flushMessages(conversationId);
      }, messageBatchWindowMs);
      queuedMessageTimers.set(conversationId, timer);
    }
  };

  const scheduleUnreadBroadcast = (conversationId: string) => {
    const existingTimer = unreadUpdateTimers.get(conversationId);
    if (existingTimer) clearTimeout(existingTimer);

    const timer = setTimeout(async () => {
      unreadUpdateTimers.delete(conversationId);

      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;

        const unreadEntries = await Promise.all(
          conversation.members.map(async (member) => {
            const unreadCount = await messageService.getUnreadCount(conversationId, member.userId);
            return [member.userId, unreadCount] as const;
          })
        );

        const unreadByUser = Object.fromEntries(unreadEntries);
        io.to(conversationId).emit('conversation:unread-updated', {
          conversationId,
          unreadByUser,
        });
      } catch (error) {
        socketLogger.error({ err: error, conversationId }, 'Fehler beim Aktualisieren der Unread-Counts');
      }
    }, unreadDebounceMs);

    unreadUpdateTimers.set(conversationId, timer);
  };

  const flushStatusQueue = async (key: string) => {
    const queuedIds = queuedStatusMessageIds.get(key);
    if (!queuedIds || queuedIds.size === 0) return;
    const timer = queuedStatusTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      queuedStatusTimers.delete(key);
    }

    queuedStatusMessageIds.delete(key);
    const [conversationId, userId, status] = key.split('|') as [string, string, MessageStatus];
    const messageIds = Array.from(queuedIds);

    try {
      await messageService.updateMessageStatus(userId, conversationId, messageIds, status);
      io.to(conversationId).emit('message:status', {
        conversationId,
        messageIds,
        userId,
        status,
      });

      if (status === 'read')
        scheduleUnreadBroadcast(conversationId);

      logSocketDebug('Nachrichtenstatus-Batch verarbeitet', {
        conversationId,
        userId,
        status,
        count: messageIds.length,
      });
    } catch (error) {
      socketLogger.error(
        { err: error, conversationId, userId, status, count: messageIds.length },
        'Fehler beim Aktualisieren des Nachrichtenstatus'
      );
    }
  };

  const queueStatusUpdate = (
    userId: string,
    conversationId: string,
    messageIds: string[],
    status: MessageStatus
  ) => {
    if (!messageIds.length) return;

    const key = `${conversationId}|${userId}|${status}`;
    const current = queuedStatusMessageIds.get(key) || new Set<string>();

    for (const id of messageIds) {
      current.add(id);
    }

    queuedStatusMessageIds.set(key, current);
    if (current.size >= messageBatchMaxSize || statusFlushWindowMs === 0) {
      void flushStatusQueue(key);
      return;
    }

    if (!queuedStatusTimers.has(key)) {
      const timer = setTimeout(() => {
        void flushStatusQueue(key);
      }, statusFlushWindowMs);
      queuedStatusTimers.set(key, timer);
    }
  };

  io.use(async (socket: AuthSocket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token)
        return next(new Error('Authentifizierungsfehler'));

      const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
      socket.userId = decoded.userId;
      await User.findByIdAndUpdate(decoded.userId, { lastSeenAt: new Date() });
      next();
    } catch (error) {
      socketLogger.error({ err: error }, 'Socket-Authentifizierungsfehler');
      next(new Error('Authentifizierungsfehler'));
    }
  });

  io.on('connection', async (socket: AuthSocket) => {
    const userId = socket.userId!;
    logSocketDebug('Benutzer verbunden', { userId });

    try {
      const conversations = await Conversation.find({
        'members.userId': userId,
      });

      conversations.forEach((conv) => {
        socket.join(conv._id.toString());
      });
      logSocketDebug('Benutzer ist beigetreten', {
        userId,
        rooms: conversations.length,
      });
    } catch (error) {
      socketLogger.error({ err: error, userId }, 'Fehler beim Beitreten');
    }

    socket.on('conversation:join', async (conversationId: string) => {
      try {
        const conversation = await Conversation.findById(conversationId);
        if (conversation && conversation.members.some((m) => m.userId === userId)) {
          socket.join(conversationId);
          logSocketDebug('Benutzer Unterhaltung beigetreten', { userId, conversationId });
        }
      } catch (error) {
        socketLogger.error({ err: error, userId, conversationId }, 'Fehler beim Beitreten zur Unterhaltung');
      }
    });

    socket.on(
      'message:send',
      async (data: {
        conversationId: string;
        kind: 'text' | 'image';
        content: any;
        replyToMessageId?: string;
      }) => {
        try {
          const message = await messageService.sendMessage(
            userId,
            data.conversationId,
            data.kind,
            data.content,
            data.replyToMessageId,
          );
          queueMessageBroadcast(data.conversationId, message);
        } catch (error: any) {
          socketLogger.error(
            { err: error, userId, conversationId: data.conversationId },
            'Fehler beim Versenden der Nachricht'
          );
          socket.emit('error', { message: error.message });
        }
      }
    );

    socket.on('message:delivered', (data: { conversationId: string; messageIds: string[] }) => {
      try {
        queueStatusUpdate(userId, data.conversationId, data.messageIds, 'delivered');
      } catch (error) {
        socketLogger.error(
          { err: error, userId, conversationId: data.conversationId },
          'Fehler beim Verarbeiten des Delivered-Events'
        );
      }
    });

    socket.on('message:read', (data: { conversationId: string; messageIds: string[] }) => {
      try {
        queueStatusUpdate(userId, data.conversationId, data.messageIds, 'read');
      } catch (error) {
        socketLogger.error(
          { err: error, userId, conversationId: data.conversationId },
          'Fehler beim Verarbeiten des Read-Events'
        );
      }
    });

    socket.on('message:edit', async (data: { messageId: string; content: any }) => {
      try {
        const message = await messageService.editMessage(userId, data.messageId, data.content);
        io.to(message.conversationId).emit('message:edited', message);
      } catch (error: any) {
        socketLogger.error({ err: error, userId, messageId: data.messageId }, 'Fehler beim Bearbeiten der Nachricht');
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('conversation:update', async (conversationId: string) => {
      try {
        const conversation = await Conversation.findById(conversationId);
        if (conversation) {
          io.to(conversationId).emit('conversation:updated', conversation.toJSON());
        }
      } catch (error) {
        socketLogger.error({ err: error, conversationId }, 'Fehler beim Aktualisieren der Unterhaltung');
      }
    });

    socket.on('typing:start', (conversationId: string) => {
      socket.to(conversationId).emit('typing:start', { userId, conversationId });
    });

    socket.on('typing:stop', (conversationId: string) => {
      socket.to(conversationId).emit('typing:stop', { userId, conversationId });
    });

    socket.on('disconnect', async () => {
      logSocketDebug('Benutzer Verbindung getrennt', { userId });

      try {
        await User.findByIdAndUpdate(userId, { lastSeenAt: new Date() });
      } catch (error) {
        socketLogger.error({ err: error, userId }, 'Fehler beim Aktualisieren der letzten Ansicht');
      }
    });
  });

  return io;
};


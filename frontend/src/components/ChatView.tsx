import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { messageApi } from '../api/messages';
import { useMessageStore } from '../store/messageStore';
import { useAuthStore } from '../store/authStore';
import { useSocket } from '../socket/useSocket';
import { MessageItem } from './MessageItem';
import { MessageComposer } from './MessageComposer';
import { TypingIndicator } from './TypingIndicator';
import { LoadingSpinner } from './LoadingSpinner';
import { conversationApi } from '../api/conversations';
import { GroupSettings } from './GroupSettings';
import { Settings } from 'lucide-react';
import { Conversation } from '../types';
import { useTypingStore } from '../store/typingStore';
import './ChatView.css';
import { FiChevronLeft } from 'react-icons/fi';

interface ChatViewProps {
  conversationId: string;
  onMessagesLoaded?: (conversationId: string) => void;
  onLeave: () => void;
  openSidebar: () => void;
}

export const ChatView = ({ conversationId, onMessagesLoaded, onLeave, openSidebar }: ChatViewProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const onMessagesLoadedRef = useRef(onMessagesLoaded);
  const [showSettings, setShowSettings] = useState(false);
  const setMessages = useMessageStore((state) => state.setMessages);
  const conversationMessages = useMessageStore((state) => state.messages[conversationId] || []);
  const { user } = useAuthStore();
  const { joinConversation, markAsDelivered, markAsRead } = useSocket();
  const clearConversationTyping = useTypingStore((state) => state.clearConversationTyping);
  const { data: fetchedMessages, isLoading: isMessagesLoading } = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messageApi.getMessages(conversationId),
    enabled: !!conversationId,
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: true,
  });

  const { data: conversation, isLoading: isConversationLoading } = useQuery<Conversation | undefined>({
    queryKey: ['conversation', conversationId],
    queryFn: () => conversationApi.getConversations().then((convs) => convs.find((c) => c._id === conversationId)),
    enabled: !!conversationId,
  });

  const resolvedConversation = conversation ?? fetchedMessages?.[0]?.conversation;
  const members = resolvedConversation?.members ?? [];

  useEffect(() => {
    onMessagesLoadedRef.current = onMessagesLoaded;
  }, [onMessagesLoaded]);

  const isSameMessages = (a: any[], b: any[]) => {
    if (a.length !== b.length) return false;

    for (let i = 0; i < a.length; i++) {
      const left = a[i];
      const right = b[i];

      if (left._id !== right._id) return false;
      if (left.editedAt !== right.editedAt) return false;
      if ((left.statusByUser?.length || 0) !== (right.statusByUser?.length || 0)) return false;
    }

    return true;
  };

  useEffect(() => {
    if (fetchedMessages) {
      const localMessages = useMessageStore.getState().messages[conversationId] || [];
      const mergedById = new Map<string, any>();

      [...fetchedMessages, ...localMessages].forEach((message) => {
        const existing = mergedById.get(message._id);
        if (!existing) {
          mergedById.set(message._id, message);
          return;
        }

        const hasNewerEdit =
          message.editedAt && (!existing.editedAt || new Date(message.editedAt) > new Date(existing.editedAt));
        const hasMoreStatus = (message.statusByUser?.length || 0) > (existing.statusByUser?.length || 0);
        if (hasNewerEdit || hasMoreStatus)
          mergedById.set(message._id, message);
      });

      const mergedMessages = Array.from(mergedById.values()).sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      if (!isSameMessages(localMessages, mergedMessages)) {
        setMessages(conversationId, mergedMessages);
      }

      onMessagesLoadedRef.current?.(conversationId);
    }
  }, [fetchedMessages, conversationId, setMessages]);

  useEffect(() => {
    if (conversationId) {
      joinConversation(conversationId);
    }

    return () => {
      clearConversationTyping(conversationId);
    };
  }, [conversationId, joinConversation, clearConversationTyping]);

  useEffect(() => {
    const unreadMessageIds = conversationMessages
      .filter((msg) => msg.senderId !== user?._id)
      .map((msg) => msg._id);

    if (unreadMessageIds.length > 0) {
      markAsDelivered(conversationId, unreadMessageIds);
      markAsRead(conversationId, unreadMessageIds);
    }
  }, [conversationMessages, conversationId, user?._id, markAsDelivered, markAsRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationMessages.length]);

  if (isMessagesLoading || isConversationLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!resolvedConversation) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <p>Unterhaltung wird geladen...</p>
      </div>
    );
  }

  return (
    <div className="chat-view-root h-full min-h-0 flex flex-col bg-white">
      <div className="chat-header px-6 py-4 border-b border-gray-200 flex items-center justify-between">
        <FiChevronLeft className="open-sidebar" size="30px" onClick={() => openSidebar()} />
        <div className="titlebar">
          <h2 className="text-lg font-semibold">
            {resolvedConversation.type === 'group'
              ? resolvedConversation.title
              : resolvedConversation.members.find((m) => m.userId !== user?._id)?.user?.username || 'Direktnachricht'}
          </h2>
          {resolvedConversation.type === 'group' && (
            <p className="text-sm text-gray-500">{resolvedConversation.members.length} Mitglieder</p>
          )}
        </div>
        {resolvedConversation.type === 'group' && (
          <button
            onClick={() => setShowSettings(true)}
            className="p-2 hover:bg-gray-100 rounded"
          >
            <Settings size={20} />
          </button>
        )}
      </div>

      <div className="chat-space flex-1 min-h-0 overflow-y-auto px-6 py-4 space-y-4">
        {conversationMessages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-gray-500">
            <p>Noch keine Nachrichten. Starten Sie die Unterhaltung!</p>
          </div>
        ) : (
          conversationMessages.map((message) => (
            <MessageItem
              key={message._id}
              message={message}
              members={members}
              isGroupMessage={resolvedConversation.type === 'group'}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="chat-bottom bg-white">
        <TypingIndicator conversationId={conversationId} members={members} />
        <div className="message-bar">
          <MessageComposer conversationId={conversationId} />
        </div>
      </div>
      {showSettings && (
        <GroupSettings
          conversationId={conversationId}
          onClose={() => setShowSettings(false)}
          onLeave={() => onLeave()}
        />
      )}
    </div>
  );
};


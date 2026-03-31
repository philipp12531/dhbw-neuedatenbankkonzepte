import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { conversationApi } from '../api/conversations';
import { Sidebar } from '../components/Sidebar';
import { ChatView } from '../components/ChatView';
import { useSocket } from '../socket/useSocket';
import { Menu } from 'lucide-react';
import {SearchModal} from "../components/SearchModal.tsx";
import {NewChatModal} from "../components/NewChatModal.tsx";

export const ChatPage = () => {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [loadedConversationId, setLoadedConversationId] = useState<string | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;
    return window.innerWidth >= 768;
  });
  useSocket();

  const { data: conversations = [], refetch } = useQuery({
    queryKey: ['conversations', showArchived],
    queryFn: () => conversationApi.getConversations(showArchived),
    refetchInterval: 10000,
  });

  const sidebarConversations = useMemo(
    () => conversations.map((conv) => {
      if (selectedConversationId === conv._id && loadedConversationId === conv._id) {
        return { ...conv, unreadCount: 0 };
      }
      return conv;
    }),
    [conversations, selectedConversationId, loadedConversationId]
  );

  const handleSelectConversation = (id: string) => {
    setSelectedConversationId(id);
    setLoadedConversationId((current) => (current === id ? current : null));

    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleMessagesLoaded = useCallback((conversationId: string) => {
    setLoadedConversationId((current) => {
      if (conversationId !== selectedConversationId) return current;
      if (current === conversationId) return current;
      return conversationId;
    });
  }, [selectedConversationId]);

  const leaveConversation = () => {
    setSelectedConversationId(null);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(true);
    }
  };

  return (
    <div className="h-screen min-h-[100dvh] bg-gray-100 md:flex relative overflow-hidden">
      {isSidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-label="Menü schließen"
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-40 transform transition-transform duration-200 md:static md:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar
          conversations={sidebarConversations}
          selectedConversationId={selectedConversationId}
          onSelectConversation={handleSelectConversation}
          showArchived={showArchived}
          onToggleArchived={() => setShowArchived(!showArchived)}
          onRefresh={refetch}
          showSearch={(toggle) => setShowSearch(toggle)}
          showNewChat={(toggle) => setShowNewChat(toggle)}
        />
      </div>

      <div className="flex-1 min-w-0 relative h-full min-h-0">
        {!isSidebarOpen && !selectedConversationId && (
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            className="md:hidden absolute top-3 left-3 z-20 p-2 bg-white border border-gray-200 rounded-lg shadow-sm"
            aria-label="Menü öffnen"
          >
            <Menu size={25} />
          </button>
        )}

        {selectedConversationId ? (
          <ChatView
            conversationId={selectedConversationId}
            onMessagesLoaded={handleMessagesLoaded}
            onLeave={leaveConversation}
            openSidebar={() => setIsSidebarOpen(true)}
          />
        ) : (
          <div className="h-full min-h-[100dvh] flex items-center justify-center text-gray-500 px-6">
            <div className="text-center">
              <h2 className="text-2xl font-semibold mb-2">Wählen Sie eine Unterhaltung</h2>
              <p>Wählen Sie einen Chat aus der Seitenleiste, um mit dem Chatten zu beginnen</p>
            </div>
          </div>
        )}
      </div>
      {showSearch && <SearchModal onClose={() => setShowSearch(false)} />}
      {showNewChat && (
          <NewChatModal
              onClose={() => setShowNewChat(false)}
              onSuccess={() => {
                setShowNewChat(false);
                refetch();
              }}
          />
      )}
    </div>
  );
};


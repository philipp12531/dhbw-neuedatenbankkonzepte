import { Conversation } from '../types';
import { useAuthStore } from '../store/authStore';
import { formatMessageTime } from '../utils/date';
import { MessageSquare, Users, Archive, Search, Plus, LogOut, MoreVertical, ArchiveRestore } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { authApi } from '../api/auth';
import { useNavigate } from 'react-router-dom';
import { conversationApi } from '../api/conversations';
import {useNotification} from "../context/NotificationContext.tsx";

interface SidebarProps {
  conversations: Conversation[];
  selectedConversationId: string | null;
  onSelectConversation: (id: string) => void;
  showArchived: boolean;
  onToggleArchived: () => void;
  onRefresh: () => void;
  showNewChat: (toggle: boolean) => void;
  showSearch: (toggle: boolean) => void;
}

export const Sidebar = ({
  conversations,
  selectedConversationId,
  onSelectConversation,
  showArchived,
  onToggleArchived,
  onRefresh,
  showNewChat,
  showSearch,
}: SidebarProps) => {
  const { user, clearAuth, refreshToken } = useAuthStore();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const navigate = useNavigate();
  const { showToast } = useNotification();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!openMenuId) return;

      if (openMenuId && menuRefs.current[openMenuId]) {
        const target = event.target as HTMLElement;
        const isClickInside = menuRefs.current[openMenuId]?.contains(target) ?? false;
        if (!isClickInside) setOpenMenuId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuId]);

  const handleLogout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken);
      clearAuth();
      navigate('/login');
    } catch (error) {
      showToast({
        message: 'Abmeldung fehlgeschlagen',
        type: 'error',
      });
    }
  };

  const handleArchiveConversation = async (conversationId: string) => {
    try {
      await conversationApi.archiveConversation(conversationId);
      setOpenMenuId(null);
      showToast({
        message: 'Chat erfolgreich archiviert',
        type: 'success',
      });
      onRefresh();
    } catch (error) {
      if (error instanceof Error)
        console.error("Error Message:", error.message);
      showToast({
        message: 'Fehler beim Archivieren',
        type: 'error',
      });
    }
  };

  const handleUnarchiveConversation = async (conversationId: string) => {
    try {
      await conversationApi.unarchiveConversation(conversationId);
      setOpenMenuId(null);
      showToast({
        message: 'Chat wiederhergestellt',
        type: 'success',
      });
      onRefresh();
    } catch (error) {
      if (error instanceof Error)
        console.error("Error Message:", error.message);
      showToast({
        message: 'Fehler beim Entarchivieren',
        type: 'error',
      });
    }
  };

  const getConversationTitle = (conv: Conversation) => {
    if (conv.type === 'group')
      return conv.title || 'Unnamed Group';
    const otherMember = conv.members.find((m) => m.userId !== user?._id);
    return otherMember?.user?.username || otherMember?.userId || 'Unknown User';
  };

  return (
    <>
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col h-full">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-bold">Chats</h1>
            <button onClick={handleLogout} className="p-2 hover:bg-gray-100 rounded-lg transition" title="Abmelden">
              <LogOut size={20} />
            </button>
          </div>
          <div className="text-sm text-gray-600 mb-3">
            Willkommen, <span className="font-semibold">{user?.username}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => showNewChat(true)}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition">
              <Plus size={18} />
              Neuer Chat
            </button>
            <button
              onClick={() => showSearch(true)}
              className="p-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              title="Suchen"
            >
              <Search size={18} />
            </button>
            <button
              onClick={onToggleArchived}
              className={`p-2 border rounded-lg transition ${
                showArchived
                  ? 'bg-blue-100 border-blue-300 text-blue-700'
                  : 'border-gray-300 hover:bg-gray-50'
              }`}
              title={showArchived ? 'Aktive anzeigen' : 'Archivierte anzeigen'}
            >
              <Archive size={18} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-4 text-center text-gray-500">
              <p>{showArchived ? 'Keine archivierten Chats' : 'Keine Unterhaltungen vorhanden'}</p>
              <p className="text-sm mt-2">Klicken Sie auf "Neuer Chat", um zu beginnen</p>
            </div>
          ) : (
            conversations.map((conv: Conversation) => (
              <div
                key={conv._id}
                className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition flex items-start gap-3 group relative ${
                  selectedConversationId === conv._id ? 'bg-blue-50' : ''
                }`}
              >
                <div
                  onClick={() => onSelectConversation(conv._id)}
                  className="flex items-start gap-3 flex-1"
                >
                  <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
                    {
                      conv.type === 'group' ? (
                        <Users size={24} className="text-gray-600" />
                      ) :
                      (
                          <MessageSquare size={24} className="text-gray-600" />
                      )
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-semibold truncate">{getConversationTitle(conv)}</h3>
                      {
                        conv.lastMessageAt && (<span className="text-xs text-gray-500 ml-2">{formatMessageTime(conv.lastMessageAt)}</span>)
                      }
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-gray-600 truncate">
                        {
                          conv.type === 'group' ?
                              `${conv.members.length} Mitglieder` : 'Direktnachricht'
                        }
                      </p>
                      {
                        conv.unreadCount !== undefined && conv.unreadCount > 0 && (
                          <span className="bg-blue-600 text-white text-xs font-semibold px-2 py-1 rounded-full">
                            {conv.unreadCount}
                          </span>
                        )
                      }
                    </div>
                  </div>
                </div>
                <div className="relative" ref={(el) => { if (el) menuRefs.current[conv._id] = el; }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenMenuId(openMenuId === conv._id ? null : conv._id);
                    }}
                    className="p-1 hover:bg-gray-200 rounded opacity-0 group-hover:opacity-100 transition"
                    title="Optionen"
                  >
                    <MoreVertical size={18} />
                  </button>
                  {
                    openMenuId === conv._id && (
                      <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                        {
                          showArchived ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUnarchiveConversation(conv._id);
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2 text-left hover:bg-gray-100 text-gray-700 first:rounded-t-lg"
                          >
                            <ArchiveRestore size={16} />
                            Entarchivieren
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleArchiveConversation(conv._id);
                            }}
                            className="w-full flex items-center gap-2 px-4 py-2 text-left hover:bg-gray-100 text-gray-700 first:rounded-t-lg"
                          >
                            <Archive size={16} />
                            Archivieren
                          </button>
                        )}
                      </div>
                    )
                  }
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
};


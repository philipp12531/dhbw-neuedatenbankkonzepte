import { useState } from 'react';
import { X, MessageSquare } from 'lucide-react';
import { searchApi } from '../api/search';
import { User, Message } from '../types';
import { formatMessageTime } from '../utils/date';
import { useAuthStore } from '../store/authStore';
import { ProtectedImage } from './ProtectedImage';

interface SearchModalProps {
  onClose: () => void;
}

export const SearchModal = ({ onClose }: SearchModalProps) => {
  const [query, setQuery] = useState('');
  const [searchType, setSearchType] = useState<'users' | 'messages'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const { user: currentUser } = useAuthStore();

  const handleSearch = async () => {
    if (!query.trim()) return;

    setLoading(true);
    try {
      if (searchType === 'users') {
        const results = await searchApi.searchUsers(query);
        setUsers(results);
        setMessages([]);
      } else {
        const results = await searchApi.searchMessages(query);
        setMessages(results);
        setUsers([]);
        if (results.length === 0) {
          console.log('Keine Nachrichten gefunden');
        }
      }
    } catch (error) {
      console.error('Suche fehlgeschlagen');
    } finally {
      setLoading(false);
    }
  };

  const getMessagePreview = (message: Message): string => {
    if (message.kind === 'text')
      return message.content.text || '';
    else if (message.kind === 'image')
      return message.content.text ? `${message.content.text}` : 'Bild';
    else if (message.kind === 'system')
      return message.content.systemMessage || 'System-Nachricht';
    return '';
  };

  const getConversationName = (message: Message): string => {
    if (!message.conversation)
      return 'Unbekannter Chat';
    if (message.conversation.type === 'group')
      return message.conversation.title || 'Unbenannte Gruppe';

    const otherMember = message.conversation.members.find(
      (m) => m.userId !== currentUser?._id
    );
    return otherMember?.user?.username || 'Unbekannter Benutzer';
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[80vh] flex flex-col">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Suchen</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X size={20} />
          </button>
        </div>

        <div className="p-4 border-b border-gray-200">
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => {
                setSearchType('users');
                setMessages([]);
              }}
              className={`flex-1 py-2 rounded-lg transition ${ searchType === 'users' ? 'bg-blue-600 text-white' : 'bg-gray-100' }`}
            >Benutzer</button>
            <button
              onClick={() => {
                setSearchType('messages');
                setUsers([]);
              }}
              className={`flex-1 py-2 rounded-lg transition ${ searchType === 'messages' ? 'bg-blue-600 text-white' : 'bg-gray-100' }`}
            >Nachrichten</button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder={`${searchType === 'users' ? 'Benutzer' : 'Nachrichten'} durchsuchen...`}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition"
            >{loading ? 'Sucht...' : 'Suchen'}</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4">
          {searchType === 'users' && users.length > 0 && (
            <div className="space-y-2">
              {users.map((user) => (
                <div key={user._id} className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition">
                  <div className="font-semibold">{user.username}</div>
                  <div className="text-sm text-gray-600">{user.email}</div>
                </div>
              ))}
            </div>
          )}
          {
            searchType === 'messages' && messages.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm text-gray-600 mb-3">
                  {messages.length} {messages.length === 1 ? 'Nachricht' : 'Nachrichten'} gefunden
                </div>
                {messages.map((message) => (
                  <div
                    key={message._id}
                    className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <MessageSquare size={20} className="text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-blue-600">
                              {getConversationName(message)}
                            </span>
                            <span className="text-xs text-gray-400">•</span>
                            <span className="text-xs text-gray-500">
                              {formatMessageTime(message.createdAt)}
                            </span>
                          </div>
                          {message.editedAt && (
                            <span className="text-xs text-gray-400 italic">bearbeitet</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-900 break-words">
                          {getMessagePreview(message)}
                        </p>
                        {message.kind === 'image' && message.content.imageUrl && (
                          <div className="mt-2">
                            <ProtectedImage
                              isOwn={false}
                              src={message.content.imageUrl}
                              alt="Nachrichtenbild"
                              className="max-w-xs rounded-lg"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          }
          {
            searchType === 'users' && users.length === 0 && query && !loading && (
              <div className="text-center text-gray-500 py-8">
                <p>Keine Benutzer gefunden</p>
              </div>
            )
          }
          {
            searchType === 'messages' && messages.length === 0 && query && !loading && (
              <div className="text-center text-gray-500 py-8">
                <p>Keine Nachrichten gefunden</p>
              </div>
            )
          }
          {
            !query && !loading && (
              <div className="text-center text-gray-400 py-8">
                <p>Gib einen Suchbegriff ein</p>
              </div>
            )
          }
        </div>
      </div>
    </div>
  );
};


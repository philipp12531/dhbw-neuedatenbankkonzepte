import { useState } from 'react';
import { X, Users, MessageSquare } from 'lucide-react';
import { conversationApi } from '../api/conversations';
import { searchApi } from '../api/search';
import { User } from '../types';

interface NewChatModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export const NewChatModal = ({ onClose, onSuccess }: NewChatModalProps) => {
  const [chatType, setChatType] = useState<'direct' | 'group'>('direct');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      const results = await searchApi.searchUsers(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Suche fehlgeschlagen');
    }
  };

  const toggleUser = (user: User) => {
    if (selectedUsers.find((u) => u._id === user._id)) {
      setSelectedUsers(selectedUsers.filter((u) => u._id !== user._id));
    } else {
      setSelectedUsers([...selectedUsers, user]);
    }
  };

  const handleCreate = async () => {
    setLoading(true);

    try {
      if (chatType === 'direct') {
        if (selectedUsers.length === 0) {
          console.error('Bitte wählen Sie einen Benutzer aus');
          return;
        }
        await conversationApi.createDirectConversation(selectedUsers[0]._id);
        console.log('Direkter Chat erstellt');
      } else {
        if (!groupTitle.trim()) {
          console.error('Bitte geben Sie einen Gruppentitel ein');
          return;
        }
        if (selectedUsers.length === 0) {
          console.error('Bitte wählen Sie mindestens ein Mitglied aus');
          return;
        }
        await conversationApi.createGroup(
          groupTitle,
          selectedUsers.map((u) => u._id),
          groupDescription
        );
        console.log('Gruppe erstellt');
      }
      onSuccess();
    } catch (error: any) {
      console.error(error.response?.data?.message || 'Fehler beim Erstellen des Chats');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-semibold">Neuer Chat</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X size={20} />
          </button>
        </div>
        <div className="p-4">
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setChatType('direct')}
              className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 transition ${
                chatType === 'direct' ? 'bg-blue-600 text-white' : 'bg-gray-100'
              }`}
            >
              <MessageSquare size={20}/>
              Direkt
            </button>
            <button
              onClick={() => setChatType('group')}
              className={`flex-1 py-3 rounded-lg flex items-center justify-center gap-2 transition ${
                chatType === 'group' ? 'bg-blue-600 text-white' : 'bg-gray-100'
              }`}
            >
              <Users size={20} />Gruppe
            </button>
          </div>

          {
            chatType === 'group' && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Gruppentitel *
                </label>
                <input
                  type="text"
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  placeholder="Geben Sie einen Gruppennamen ein"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />

                <label className="block text-sm font-medium text-gray-700 mb-2 mt-3">
                  Beschreibung (optional)
                </label>
                <textarea
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="Geben Sie eine Gruppenbeschreibung ein"
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )
          }
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {chatType === 'direct' ? 'Benutzer auswählen' : 'Mitglieder hinzufügen'}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Nach Benutzern suchen..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={handleSearch}
                className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition"
              >
                Suchen
              </button>
            </div>
          </div>
          {
            selectedUsers.length > 0 && (
              <div className="mb-4">
                <div className="text-sm font-medium text-gray-700 mb-2">Ausgewählt:</div>
                <div className="flex flex-wrap gap-2">
                  {selectedUsers.map((user) => (
                    <div
                      key={user._id}
                      className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full flex items-center gap-2"
                    >
                      {user.username}
                      <button onClick={() => toggleUser(user)} className="hover:text-blue-900">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          }
          {
            searchResults.length > 0 && (
              <div className="mb-4 max-h-60 overflow-y-auto border border-gray-200 rounded-lg">
                {
                  searchResults.map((user) => {
                    const isSelected = selectedUsers.find((u) => u._id === user._id);
                    return (
                      <div
                        key={user._id}
                        onClick={() => {
                          if (chatType === 'direct') {
                            setSelectedUsers([user]);
                          } else {
                            toggleUser(user);
                          }
                        }}
                        className={`p-3 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${
                          isSelected ? 'bg-blue-50' : ''
                        }`}
                      >
                        <div className="font-semibold">{user.username}</div>
                        <div className="text-sm text-gray-600">{user.email}</div>
                      </div>
                    );
                  })
                }
              </div>
              )
          }

          <button
            onClick={handleCreate}
            disabled={loading || selectedUsers.length === 0}
            className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
          >
            {loading ? 'Wird erstellt...' : `${chatType === 'direct' ? 'Chat' : 'Gruppe'} erstellen`}
          </button>
        </div>
      </div>
    </div>
  );
};


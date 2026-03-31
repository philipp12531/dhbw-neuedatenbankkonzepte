import { useState } from 'react';
import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import { conversationApi } from '../api/conversations';
import { searchApi } from '../api/search';
import { useAuthStore } from '../store/authStore';
import { useNotification } from '../context/NotificationContext';
import { User } from '../types';
import { Users, Edit2, LogOut, X, Check } from 'lucide-react';

interface GroupSettingsProps {
  conversationId: string;
  onClose: () => void;
  onLeave: () => void;
}

export const GroupSettings = ({ conversationId, onClose, onLeave }: GroupSettingsProps) => {
  const { user } = useAuthStore();
  const { showToast } = useNotification();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [newMemberQuery, setNewMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const { data: conversation, isLoading } = useQuery({
    queryKey: ['conversation', conversationId],
    queryFn: async () => {
      const convs = await conversationApi.getConversations();
      return convs.find(c => c._id === conversationId);
    },
  });

  const refreshConversation = async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ['conversation', conversationId],
      }),
      queryClient.invalidateQueries({
        queryKey: ['conversations'],
      }),
    ]);
  };

  const handleSearchUsers = async () => {
    const query = newMemberQuery.trim();
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      setIsSearching(true);
      const users = await searchApi.searchUsers(query);
      const memberIds = new Set(conversation?.members.map((member) => member.userId) || []);
      setSearchResults(users.filter((candidate) => !memberIds.has(candidate._id)));
    } catch (error: any) {
      showToast({
        message: error?.response?.data?.message || 'Benutzersuche fehlgeschlagen.',
        type: 'error',
      });
    } finally {
      setIsSearching(false);
    }
  };

  const updateMutation = useMutation({
    mutationFn: (data: { title?: string; description?: string }) =>
      conversationApi.updateGroup(conversationId, data),
    onSuccess: () => {
      refreshConversation().then(() => setIsEditing(false));
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) =>
      conversationApi.removeMember(conversationId, userId),
    onSuccess: () => refreshConversation(),
  });

  const promoteAdminMutation = useMutation({
    mutationFn: (userId: string) =>
      conversationApi.promoteToAdmin(conversationId, userId),
    onSuccess: () => refreshConversation(),
  });

  const demoteAdminMutation = useMutation({
    mutationFn: (userId: string) =>
      conversationApi.demoteFromAdmin(conversationId, userId),
    onSuccess: () => refreshConversation(),
  });

  const leaveGroupMutation = useMutation({
    mutationFn: () => conversationApi.leaveGroup(conversationId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['conversations'] });
      showToast({
        message: 'Du hast die Gruppe verlassen.',
        type: 'success',
      });
      onLeave();
      onClose();
    },
    onError: () => {
      showToast({
        message: 'Ein Fehler ist beim Verlassen ist aufgetreten.',
        type: 'error',
      });
    }
  })

  const addMemberMutation = useMutation({
    mutationFn: (userId: string) => conversationApi.addMember(conversationId, userId),
    onSuccess: async () => {
      await refreshConversation();
      setNewMemberQuery('');
      setSearchResults([]);
      showToast({
        message: 'Mitglied wurde hinzugefügt.',
        type: 'success',
      });
    },
    onError: (error: any) => {
      showToast({
        message: error?.response?.data?.message || 'Mitglied konnte nicht hinzugefuegt werden.',
        type: 'error',
      });
    },
  });

  const isCurrentUserAdmin = conversation?.members.some(
    m => m.userId === user?._id && m.role === 'admin'
  );

  if (isLoading) return <div className="p-4">Lädt...</div>;
  if (!conversation) return <div className="p-4">Nicht gefunden</div>;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg w-96 max-h-[90vh] overflow-y-auto">
        <div className="p-4 border-b flex justify-between items-center bg-blue-50">
          <h2 className="text-lg font-semibold">Gruppen-Einstellungen</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={20} />
          </button>
        </div>
        <div className="p-4 border-b">
          {isEditing ? (
            <div className="space-y-3">
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Gruppenname"
                className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Beschreibung"
                className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={3}
              />
              <div className="flex gap-2">
                <button
                  onClick={() => updateMutation.mutate({ title, description })}
                  className="flex-1 px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-2"
                  disabled={updateMutation.isPending}
                >
                  <Check size={16} /> Speichern
                </button>
                <button onClick={() => setIsEditing(false)} className="flex-1 px-3 py-2 border rounded hover:bg-gray-50">
                  Abbrechen
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-semibold text-lg">{conversation.title}</h3>
                  {conversation.description && (
                    <p className="text-sm text-gray-600 mt-1">{conversation.description}</p>
                  )}
                </div>
                {isCurrentUserAdmin && (
                  <button
                    onClick={() => {
                      setTitle(conversation.title || '');
                      setDescription(conversation.description || '');
                      setIsEditing(true);
                    }}
                    className="p-2 hover:bg-gray-100 rounded"
                  >
                    <Edit2 size={16} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
        <div className="p-4">
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            <Users size={16} /> Mitglieder ({conversation.members.length})
          </h4>

          {isCurrentUserAdmin && (
            <div className="mb-4 p-3 border rounded bg-gray-50">
              <p className="text-sm font-medium mb-2">Mitglied hinzufuegen</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newMemberQuery}
                  onChange={(e) => setNewMemberQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      void handleSearchUsers();
                    }
                  }}
                  placeholder="Benutzername oder E-Mail suchen"
                  className="flex-1 px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={() => {
                    void handleSearchUsers();
                  }}
                  disabled={isSearching || newMemberQuery.trim().length < 2}
                  className="px-3 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
                >
                  {isSearching ? 'Sucht...' : 'Suchen'}
                </button>
              </div>

              {newMemberQuery.trim().length > 0 && newMemberQuery.trim().length < 2 && (
                <p className="text-xs text-gray-500 mt-2">Bitte mindestens 2 Zeichen eingeben.</p>
              )}

              {searchResults.length > 0 && (
                <div className="mt-2 space-y-2">
                  {searchResults.map((candidate) => (
                    <div key={candidate._id} className="flex items-center justify-between p-2 bg-white border rounded">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{candidate.username}</p>
                        <p className="text-xs text-gray-500 truncate">{candidate.email}</p>
                      </div>
                      <button
                        onClick={() => addMemberMutation.mutate(candidate._id)}
                        disabled={addMemberMutation.isPending}
                        className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:bg-gray-200"
                      >
                        Zur Gruppe hinzufügen
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {!isSearching && newMemberQuery.trim().length >= 2 && searchResults.length === 0 && (
                <p className="text-xs text-gray-500 mt-2">Keine passenden Benutzer gefunden oder bereits in der Gruppe.</p>
              )}
            </div>
          )}

          <div className="space-y-2">
            {conversation.members.map(member => (
              <div key={member.userId} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded border">
                <div className="flex-1 min-w-0">
                  <p className="font-medium">{member.user?.username || 'Unbekannt'}</p>
                  <p className="text-xs text-gray-500">
                    {member.role === 'admin' ? 'Admin' : 'Mitglied'}
                  </p>
                </div>
                {isCurrentUserAdmin && member.userId !== user?._id && (
                  <div className="flex gap-1">
                    {member.role !== 'admin' ? (
                      <button
                        onClick={() => promoteAdminMutation.mutate(member.userId)}
                        className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                        disabled={promoteAdminMutation.isPending}
                      >
                        Admin
                      </button>
                    ) : (
                      <button
                        onClick={() => demoteAdminMutation.mutate(member.userId)}
                        className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                        disabled={demoteAdminMutation.isPending}
                      >
                        Demote
                      </button>
                    )}
                    <button
                      onClick={() => removeMemberMutation.mutate(member.userId)}
                      className="px-2 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                      disabled={removeMemberMutation.isPending}
                    >
                      X
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 border-t">
          <button
            onClick={() => leaveGroupMutation.mutate()}
            className="w-full px-3 py-2 bg-red-100 text-red-700 rounded hover:bg-red-200 flex items-center justify-center gap-2"
            disabled={removeMemberMutation.isPending}
          >
            <LogOut size={16} /> Gruppe verlassen
          </button>
        </div>
      </div>
    </div>
  );
};


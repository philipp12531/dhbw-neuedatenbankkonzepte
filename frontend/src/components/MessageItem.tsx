import { ConversationMember, Message } from '../types';
import { useAuthStore } from '../store/authStore';
import { useMessageStore } from '../store/messageStore';
import { formatMessageTime } from '../utils/date';
import {Check, CheckCheck, Edit, Edit2} from 'lucide-react';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { messageApi } from '../api/messages';
import { useNotification } from '../context/NotificationContext';
import { ProtectedImage } from './ProtectedImage';

interface MessageItemProps {
  message: Message;
  members: ConversationMember[];
  isGroupMessage: boolean;
}

export const MessageItem = ({ message, members, isGroupMessage }: MessageItemProps) => {
  const { user } = useAuthStore();
  const { updateMessage } = useMessageStore();
  const { showToast } = useNotification();
  const isOwn = message.senderId === user?._id;
  const [isEditing, setIsEditing] = useState(false);
  const [draftText, setDraftText] = useState(message.content.text || '');
  const senderName = !isOwn
    ? members.find((m) => m.userId === message.senderId)?.user?.username ?? "Ehemaliger Benutzer"
    : undefined;

  const editMutation = useMutation({
    mutationFn: (text: string) => messageApi.editMessage(message._id, { text }),
    onSuccess: (updatedMessage) => {
      updateMessage(updatedMessage);
      setIsEditing(false);
      setDraftText(updatedMessage.content.text || '');
    },
    onError: (error: any) => {
      showToast({
        message: error?.response?.data?.message || 'Nachricht konnte nicht bearbeitet werden.',
        type: 'error',
      });
    },
  });

  const startEditing = () => {
    setDraftText(message.content.text || '');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraftText(message.content.text || '');
    setIsEditing(false);
  };

  const saveEdit = () => {
    const trimmed = draftText.trim();
    const currentText = (message.content.text || '').trim();

    if (!trimmed) {
      showToast({
        message: 'Nachricht darf nicht leer sein.',
        type: 'warning',
      });
      return;
    }

    if (trimmed === currentText) {
      setIsEditing(false);
      return;
    }

    editMutation.mutate(trimmed);
  };

  if (message.kind === 'system') {
    return (
      <div className="flex justify-center">
        <div className="bg-gray-100 text-gray-600 text-sm px-4 py-2 rounded-full">
          {message.content.systemMessage}
        </div>
      </div>
    );
  }

  const getMessageStatus = () => {
    if (!isOwn) return null;
    const otherUsersStatus = message.statusByUser.filter((s) => s.userId !== user?._id);

    if (otherUsersStatus.length === 0) {
      return <Check size={16} className="text-gray-400" />;
    }

    const allRead = otherUsersStatus.every((s) => s.status === 'read');
    if (allRead) {
      return (
        <div className="flex items-center gap-1" title="Gelesen">
          <CheckCheck size={16} className="text-blue-400" />
        </div>
      );
    }

    const allDelivered = otherUsersStatus.every((s) =>
      s.status === 'delivered' || s.status === 'read'
    );
    if (allDelivered) {
      return (
        <div className="flex items-center gap-1" title="Zugestellt">
          <CheckCheck size={16} className="text-gray-300" />
        </div>
      );
    }

    return (
      <div className="flex items-center gap-1" title="Gesendet">
        <Check size={16} className="text-gray-300" />
      </div>
    );
  };

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-2 rounded-lg ${
          isOwn ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-900'
        }`}
      >
        {!isOwn && isGroupMessage && senderName && <span className="text-blue-600 font-semibold">{senderName}</span>}
        {message.kind === 'text' && (
          <div>
            {isEditing ? (
              <div className="space-y-2 min-w-[290px]">
                <textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={3}
                  className={`w-full h-[300px] px-2 py-1 rounded border resize-none text-sm ${
                    isOwn
                      ? 'bg-blue-500 border-blue-300 text-white placeholder:text-blue-100'
                      : 'bg-white border-gray-300 text-gray-900'
                  }`}
                />
                <div className="flex items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={cancelEditing}
                    disabled={editMutation.isPending}
                    className={`px-2 py-1 rounded text-xs ${
                      isOwn
                        ? 'bg-blue-500 text-white border border-blue-300'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    Abbrechen
                  </button>
                  <button
                    type="button"
                    onClick={saveEdit}
                    disabled={editMutation.isPending}
                    className="px-2 py-1 rounded text-xs bg-green-600 text-white hover:bg-green-700 disabled:bg-gray-400"
                  >
                    {editMutation.isPending ? 'Speichert...' : 'Speichern'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-start gap-2 justify-between mb-5">
                {message.content.text}
                {isOwn && (
                  <button
                    type="button"
                    onClick={startEditing}
                    className={`inline-flex items-center opacity-80 hover:opacity-100 ${
                      isOwn ? 'text-blue-100' : 'text-gray-500'
                    }`}
                    title="Nachricht bearbeiten"
                  >
                    <Edit size={17} />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {message.kind === 'image' && message.content.imageUrl && (
          <div>
            <ProtectedImage src={message.content.imageUrl} isOwn={isOwn} alt="Uploaded" className="rounded-lg max-w-full h-auto" />
            {message.content.text && <div className="mt-2">{message.content.text}</div>}
          </div>
        )}

        <div className={`flex items-center gap-2 text-xs mt-1 ${isOwn ? 'text-blue-100' : 'text-gray-500'}`}>
          <span>{formatMessageTime(message.createdAt)}</span>
          {
              message.kind === "text" && message.editedAt && (
                  <span className="inline-flex items-center gap-1 text-xs opacity-70 ml-2">
                <Edit2 size={12} />
                bearbeitet
              </span>
              )
          }
          {getMessageStatus()}
        </div>
      </div>
    </div>
  );
};

import { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Loader } from 'lucide-react';
import { useSocket } from '../socket/useSocket';
import { uploadApi } from '../api/upload';
import { validateImageFile } from '../utils/validation';
import { useNotification } from '../context/NotificationContext.tsx';

interface MessageComposerProps {
  conversationId: string;
}

export const MessageComposer = ({ conversationId }: MessageComposerProps) => {
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { sendMessage, startTyping, stopTyping } = useSocket();
  const { showToast } = useNotification();

  const handleSend = () => {
    if (!text.trim()) return;
    sendMessage(conversationId, 'text', { text: text.trim() });
    setText('');
    if (typingTimeoutRef.current)
      clearTimeout(typingTimeoutRef.current);
    setIsTyping(false);
    stopTyping(conversationId);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTextChange = (value: string) => {
    setText(value);

    if (value.length > 0) {
      if (!isTyping) {
        setIsTyping(true);
        startTyping(conversationId);
      }

      if (typingTimeoutRef.current)
        clearTimeout(typingTimeoutRef.current);

      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
        stopTyping(conversationId);
      }, 3000);
    } else {
      if (isTyping) {
        setIsTyping(false);
        stopTyping(conversationId);
      }
      if (typingTimeoutRef.current)
        clearTimeout(typingTimeoutRef.current);
    }
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (isTyping)
        stopTyping(conversationId);
    };
  }, [conversationId, isTyping, stopTyping]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!validateImageFile(file)) {
      showToast({
        message: 'Ungültige Bilddatei. Max. Größe 5 MB, Formate: JPG, PNG, GIF, WebP',
        type: 'error',
      });
      return;
    }

    setUploading(true);
    try {
      const imageUrl = await uploadApi.uploadImage(file);
      sendMessage(conversationId, 'image', { imageUrl, text: text.trim() || undefined });
      setText('');

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      setIsTyping(false);
      stopTyping(conversationId);
    } catch (error) {
      showToast({
        message: 'Fehler beim Hochladen des Bildes. Bitte versuchen Sie es erneut.',
        type: 'error',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="px-6 py-4 border-t border-gray-200">
      <div className="flex items-end gap-2">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition disabled:opacity-50"
          title="Upload image"
        >{uploading ? <Loader size={20} className="animate-spin" /> : <ImageIcon size={20} />}</button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
        <textarea
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          style={{ minHeight: '40px', maxHeight: '120px' }}
        />
        <button
          onClick={handleSend}
          disabled={!text.trim() || uploading}
          className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};


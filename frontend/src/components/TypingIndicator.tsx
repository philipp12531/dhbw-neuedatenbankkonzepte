import { ConversationMember } from '../types';
import { useTypingStore } from '../store/typingStore';

interface TypingIndicatorProps {
  conversationId: string;
  members: ConversationMember[];
}

const buildTypingText = (usernames: string[]) => {
  if (usernames.length === 1)
    return `${usernames[0]} schreibt...`;
  if (usernames.length === 2)
    return `${usernames[0]} und ${usernames[1]} schreiben...`;
  return `${usernames[0]} und ${usernames.length - 1} weitere schreiben...`;
};

export const TypingIndicator = ({ conversationId, members }: TypingIndicatorProps) => {
  const typingUserIds = useTypingStore((state) => state.typingByConversation[conversationId] || []);
  if (typingUserIds.length === 0)
    return <div className="typing-indicator-empty" />;

  const usernames = typingUserIds
    .map((userId) => members.find((member) => member.userId === userId)?.user?.username || 'Jemand')
    .filter((value, index, allValues) => allValues.indexOf(value) === index);

  return (
    <div className="typing-indicator px-6 pb-1 text-sm text-gray-500 flex items-center gap-2" aria-live="polite">
      <span className="inline-flex gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" />
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:120ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce [animation-delay:240ms]" />
      </span>
      <span>{buildTypingText(usernames)}</span>
    </div>
  );
};


export interface User {
  _id: string;
  username: string;
  email: string;
  createdAt: string;
  lastSeenAt?: string;
}

export interface ConversationMember {
  userId: string;
  role: 'member' | 'admin';
  joinedAt: string;
  user?: User;
}

export interface Conversation {
  _id: string;
  type: 'direct' | 'group';
  members: ConversationMember[];
  title?: string;
  imageUrl?: string;
  description?: string;
  archivedBy: string[];
  lastMessageAt?: string;
  createdAt: string;
  unreadCount?: number;
}

export type MessageKind = 'text' | 'image' | 'system';

export interface MessageContent {
  text?: string;
  imageUrl?: string;
  systemMessage?: string;
}

export interface MessageStatus {
  userId: string;
  status: 'sent' | 'delivered' | 'read';
  at: string;
}

export interface Message {
  _id: string;
  conversationId: string;
  senderId: string;
  kind: MessageKind;
  content: MessageContent;
  replyToMessageId?: string;
  editedAt?: string;
  statusByUser: MessageStatus[];
  createdAt: string;
  conversation?: {
    _id: string;
    type: 'direct' | 'group';
    title?: string;
    members: ConversationMember[];
  };
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface QueuedMessage {
  id: string;
  conversationId: string;
  kind: MessageKind;
  content: MessageContent;
  replyToMessageId?: string;
  timestamp: number;
}


export interface IConversationMember {
    userId: string;
    role: 'member' | 'admin';
    joinedAt: Date;
}
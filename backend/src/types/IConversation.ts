import {IConversationMember} from "./IConversationMember";

export interface IConversation {
    _id: string;
    type: 'direct' | 'group';
    members: IConversationMember[];
    title?: string;
    imageUrl?: string;
    description?: string;
    archivedBy: string[];
    lastMessageAt?: Date;
    createdAt: Date;
}
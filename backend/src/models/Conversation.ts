import mongoose, { Schema, Model } from 'mongoose';
import { IConversationMember } from '../types/IConversationMember';
import { IConversation } from '../types/IConversation';

const conversationMemberSchema = new Schema<IConversationMember>(
  {
    userId: {
      type: String,
      required: true,
      ref: 'User',
    },
    role: {
      type: String,
      enum: ['member', 'admin'],
      default: 'member',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const conversationSchema = new Schema<IConversation>(
  {
    type: {
      type: String,
      enum: ['direct', 'group'],
      required: true,
    },
    members: [conversationMemberSchema],
    title: {
      type: String,
      trim: true,
    },
    imageUrl: {
      type: String,
    },
    description: {
      type: String,
      trim: true,
    },
    archivedBy: [
      {
        type: String,
        ref: 'User',
      },
    ],
    lastMessageAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ 'members.userId': 1, lastMessageAt: -1 });
conversationSchema.index({ type: 1 });
conversationSchema.index({ title: 'text' });

conversationSchema.set('toJSON', {
  transform: (doc, ret) => {
    const { __v, ...rest } = ret;
    return rest;
  },
});

export const Conversation: Model<IConversation> = mongoose.model<IConversation>(
  'Conversation',
  conversationSchema
);



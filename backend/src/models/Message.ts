import mongoose, { Schema, Model } from 'mongoose';
import { IMessage } from '../types/IMessage';
import { IMessageStatus } from "../types/IMessageStatus";
import {IMessageContent} from "../types/IMessageContent";


const messageContentSchema = new Schema<IMessageContent>(
  {
    text: String,
    imageUrl: String,
    systemMessage: String,
  },
  { _id: false }
);

const messageStatusSchema = new Schema<IMessageStatus>(
  {
    userId: {
      type: String,
      required: true,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['sent', 'delivered', 'read'],
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const messageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: String,
      required: true,
      ref: 'Conversation',
      index: true,
    },
    senderId: {
      type: String,
      required: true,
      ref: 'User',
    },
    kind: {
      type: String,
      enum: ['text', 'image', 'system'],
      required: true,
    },
    content: {
      type: messageContentSchema,
      required: true,
    },
    replyToMessageId: {
      type: String,
      ref: 'Message',
    },
    editedAt: {
      type: Date,
    },
    statusByUser: [messageStatusSchema],
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ 'content.text': 'text' });
messageSchema.set('toJSON', {
  transform: (doc, ret) => {
    const { __v, ...rest } = ret;
    return rest;
  },
});

export const Message: Model<IMessage> = mongoose.model<IMessage>('Message', messageSchema);



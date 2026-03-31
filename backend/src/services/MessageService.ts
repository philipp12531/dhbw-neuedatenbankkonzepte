import {Message} from '../models/Message';
import {Conversation} from '../models/Conversation';
import {BadRequestError, ForbiddenError, NotFoundError} from '../utils/errors';
import {logger} from '../utils/logger';
import {MessageKind} from '../types/MessageKind';
import {IMessageContent} from "../types/IMessageContent";
import {GetMessageDto} from "../controllers/dto/GetMessage.dto";
import { User } from '../models/User';

export class MessageService {
  async getMessages(userId: string, conversationId: string, cursor?: string, limit = 50) {
    const conversation = await Conversation.findById(conversationId);
    if (!conversation)
      throw new NotFoundError('Unterhaltung nicht gefunden');
    if (!conversation.members.some((m) => m.userId === userId))
      throw new ForbiddenError('Du bist nicht Mitglied dieser Unterhaltung');

    const query: any = { conversationId };
    if (cursor) query.createdAt = { $lt: new Date(cursor) };

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(limit);

    return messages.map((m) => new GetMessageDto(m)).reverse();
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    kind: MessageKind,
    content: IMessageContent,
    replyToMessageId?: string
  ) {
    const conversation = await Conversation.findById(conversationId);
    if (!conversation)
      throw new NotFoundError('Unterhaltung nicht gefunden');
    if (!conversation.members.some((m) => m.userId === userId))
      throw new ForbiddenError('Du bist nicht Mitglied dieser Unterhaltung');

    if (replyToMessageId) {
      const replyMsg = await Message.findById(replyToMessageId);
      if (!replyMsg || replyMsg.conversationId !== conversationId) {
        throw new BadRequestError('Antwortnachricht nicht gefunden');
      }
    }

    const statusByUser = conversation.members.map((m) => ({
      userId: m.userId,
      status: m.userId === userId ? ('sent' as const) : ('sent' as const),
      at: new Date(),
    }));

    const message = await Message.create({
      conversationId,
      senderId: userId,
      kind,
      content,
      replyToMessageId,
      statusByUser,
    });

    await Conversation.findByIdAndUpdate(conversationId, { lastMessageAt: message.createdAt });
    return message.toJSON();
  }

  async editMessage(userId: string, messageId: string, newContent: IMessageContent) {
    const message = await Message.findById(messageId);
    if (!message)
      throw new NotFoundError('Nachricht nicht gefunden');
    if (message.senderId !== userId)
      throw new ForbiddenError('Du kannst nur deine eigenen Nachrichten bearbeiten');
    if (message.kind !== 'text')
      throw new BadRequestError('Du kannst nur Textnachrichten bearbeiten');

    message.content = newContent;
    message.editedAt = new Date();
    await message.save();
    return message.toJSON();
  }

  async updateMessageStatus(
    userId: string,
    conversationId: string,
    messageIds: string[],
    status: 'delivered' | 'read'
  ) {
    const statusOrder = { sent: 0, delivered: 1, read: 2 };

    try {
      const result = await Message.updateMany(
        {
          _id: { $in: messageIds },
          conversationId,
          senderId: { $ne: userId },
          'statusByUser.userId': userId,
        },
        [
          {
            $set: {
              'statusByUser': {
                $map: {
                  input: '$statusByUser',
                  as: 'status',
                  in: {
                    $cond: [
                      { $eq: ['$$status.userId', userId] },
                      {
                        userId: '$$status.userId',
                        status: {
                          $cond: [
                            {
                              $lt: [
                                {
                                  $indexOfArray: [
                                    ['sent', 'delivered', 'read'],
                                    '$$status.status',
                                  ],
                                },
                                {
                                  $indexOfArray: [
                                    ['sent', 'delivered', 'read'],
                                    status,
                                  ],
                                },
                              ],
                            },
                            status,
                            '$$status.status',
                          ],
                        },
                        at: {
                          $cond: [
                            {
                              $lt: [
                                {
                                  $indexOfArray: [
                                    ['sent', 'delivered', 'read'],
                                    '$$status.status',
                                  ],
                                },
                                {
                                  $indexOfArray: [
                                    ['sent', 'delivered', 'read'],
                                    status,
                                  ],
                                },
                              ],
                            },
                            new Date(),
                            '$$status.at',
                          ],
                        },
                      },
                      '$$status',
                    ],
                  },
                },
              },
            },
          },
        ]
      );

      return { updated: result.modifiedCount };
    } catch (error) {
      const messages = await Message.find({
        _id: { $in: messageIds },
        conversationId,
        senderId: { $ne: userId },
      });

      let updated = 0;
      for (const message of messages) {
        const userStatusIndex = message.statusByUser.findIndex((s) => s.userId === userId);
        if (userStatusIndex !== -1) {
          const currentStatus = message.statusByUser[userStatusIndex].status;

          if (statusOrder[currentStatus] < statusOrder[status]) {
            message.statusByUser[userStatusIndex].status = status;
            message.statusByUser[userStatusIndex].at = new Date();
            await message.save();
            updated++;
          }
        }
      }

      return { updated };
    }
  }

  async searchMessages(userId: string, query: string) {
    const conversations = await Conversation.find({'members.userId': userId,});
    const conversationIds = conversations.map((c) => c._id.toString());
    const userIds = new Set<string>();
    conversations.forEach((c) => {
      c.members.forEach((m) => userIds.add(m.userId));
    });

    const users = await User.find({ _id: { $in: Array.from(userIds) } });
    const userMap = new Map(users.map((u: any) => [u._id.toString(), u.toJSON()]));

    const conversationMap = new Map(
      conversations.map((c) => {
        const convObj = c.toJSON();
        return [
          c._id.toString(),
          {
            _id: convObj._id,
            type: convObj.type,
            title: convObj.title,
            members: convObj.members.map((m: any) => ({
              ...m,
              user: userMap.get(m.userId),
            })),
          },
        ];
      })
    );

    const messages = await Message.find({
      conversationId: { $in: conversationIds },
      $text: { $search: query },
    }).limit(50)
      .sort({ createdAt: -1 });

    return messages.map((m) => {
      const conversation = conversationMap.get(m.conversationId);
      return {...m.toJSON(), conversation};
    });
  }

  async getUnreadCount(conversationId: string, userId: string): Promise<number> {
    try {
      const result = await Message.aggregate([
        {
          $match: {
            conversationId,
            senderId: { $ne: userId },
          },
        },
        {
          $addFields: {
            userStatus: {
              $filter: {
                input: '$statusByUser',
                as: 'status',
                cond: { $eq: ['$$status.userId', userId] },
              },
            },
          },
        },
        {
          $match: {
            $or: [
              { userStatus: { $size: 0 } },
              {
                'userStatus.0.status': { $ne: 'read' },
              },
            ],
          },
        },
        {
          $count: 'unreadCount',
        },
      ]);

      return result.length > 0 ? result[0].unreadCount : 0;
    } catch (error) {
      logger.error('Fehler beim Zählen von ungelesenen Nachrichten:', error);
      const messages = await Message.find({
        conversationId,
        senderId: { $ne: userId },
      });

      return messages.filter((msg) => {
        const userStatus = msg.statusByUser?.find(s => s.userId === userId);
        return !userStatus || userStatus.status !== 'read';
      }).length;
    }
  }
}

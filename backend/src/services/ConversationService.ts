import { Conversation } from '../models/Conversation';
import { Message } from '../models/Message';
import { User } from '../models/User';
import { NotFoundError, ForbiddenError, BadRequestError } from '../utils/errors';

export class ConversationService {
  async getConversations(userId: string, archived?: boolean) {
    const filter: any = {'members.userId': userId};
    if (archived === true)
      filter.archivedBy = userId;
    else if (archived === false)
      filter.archivedBy = { $ne: userId };

    const conversations = await Conversation.find(filter).sort({ lastMessageAt: -1 });
    const userIds = new Set<string>();
    conversations.forEach((c) => {
      c.members.forEach((m) => userIds.add(m.userId));
    });

    const users = await User.find({ _id: { $in: Array.from(userIds) } });
    const userMap = new Map(users.map((u) => [u._id.toString(), u.toJSON()]));

    return await Promise.all(
      conversations.map(async (c) => {
        const unreadCount = await this.getUnreadCount(c._id.toString(), userId);
        const convObj = c.toJSON();

        const membersWithInfo = convObj.members.map((m: any) => ({
          ...m,
          user: userMap.get(m.userId),
        }));

        return {
          ...convObj,
          members: membersWithInfo,
          unreadCount,
        };
      })
    );
  }

  async createDirectConversation(userId: string, otherUserId: string) {
    if (userId === otherUserId)
      throw new BadRequestError('Kann keine Unterhaltung mit dir selbst erstellen');

    const otherUser = await User.findById(otherUserId);
    if (!otherUser)
      throw new NotFoundError('Benutzer nicht gefunden');

    const existing = await Conversation.findOne({
      type: 'direct',
      'members.userId': { $all: [userId, otherUserId] },
    });
    if (existing)
      return existing.toJSON();

    const conversation = await Conversation.create({
      type: 'direct',
      members: [
        { userId, role: 'member' },
        { userId: otherUserId, role: 'member' },
      ],
    });

    return conversation.toJSON();
  }

  async createGroup(userId: string, title: string, memberIds: string[], description?: string) {
    const users = await User.find({ _id: { $in: memberIds } });
    if (users.length !== memberIds.length)
      throw new BadRequestError('Einige Benutzer wurden nicht gefunden');

    const uniqueMemberIds = Array.from(new Set([userId, ...memberIds]));
    const members = uniqueMemberIds.map((id) => ({
      userId: id,
      role: id === userId ? ('admin' as const) : ('member' as const),
      joinedAt: new Date(),
    }));

    const conversation = await Conversation.create({
      type: 'group',
      title,
      description,
      members,
    });

    return conversation.toJSON();
  }

  async updateGroup(
    userId: string,
    conversationId: string,
    data: { title?: string; description?: string; imageUrl?: string }
  ) {
    const conversation = await this.getConversation(conversationId, userId);
    if (conversation.type !== 'group')
      throw new BadRequestError('Keine Gruppenunterhaltung');

    if (!this.isAdmin(conversation, userId))
      throw new ForbiddenError('Nur Administratoren können die Gruppe aktualisieren');

    const updated = await Conversation.findByIdAndUpdate(
      conversationId,
      { $set: data },
      { new: true }
    );

    return updated?.toJSON();
  }

  async addMember(userId: string, conversationId: string, newMemberId: string) {
    const conversation = await this.getConversation(conversationId, userId);
    if (conversation.type !== 'group')
      throw new BadRequestError('Keine Gruppenunterhaltung');
    if (!this.isAdmin(conversation, userId))
      throw new ForbiddenError('Nur Administratoren können Mitglieder hinzufügen');
    if (conversation.members.some((m) => m.userId === newMemberId))
      throw new BadRequestError('Benutzer ist bereits in der Gruppe');

    const newUser = await User.findById(newMemberId);
    if (!newUser) throw new NotFoundError('Benutzer nicht gefunden');

    const updated = await Conversation.findByIdAndUpdate(
      conversationId,
      {
        $push: {
          members: {
            userId: newMemberId,
            role: 'member',
            joinedAt: new Date(),
          },
        },
      },
      { new: true }
    );

    await Message.create({
      conversationId,
      senderId: userId,
      kind: 'system',
      content: {
        systemMessage: `${newUser.username} wurde zur Gruppe hinzugefügt`,
      },
      statusByUser: [],
    });

    return updated?.toJSON();
  }

  async removeMember(userId: string, conversationId: string, memberId: string) {
    const conversation = await this.getConversation(conversationId, userId);
    if (conversation.type !== 'group')
      throw new BadRequestError('Keine Gruppenunterhaltung');
    if (!this.isAdmin(conversation, userId))
      throw new ForbiddenError('Nur Administratoren können Mitglieder entfernen');
    if (userId === memberId)
      throw new BadRequestError('Kannst dich nicht selbst entfernen');

    const member = await User.findById(memberId);
    const updated = await Conversation.findByIdAndUpdate(
      conversationId,
      { $pull:
        {
          members: { userId: memberId }
        }
      },
      { new: true }
    );

    if (member) {
      await Message.create({
        conversationId,
        senderId: userId,
        kind: 'system',
        content: {
          systemMessage: `${member.username} wurde aus der Gruppe entfernt`,
        },
        statusByUser: [],
      });
    }

    return updated?.toJSON();
  }

  async promoteToAdmin(userId: string, conversationId: string, memberId: string) {
    const conversation = await this.getConversation(conversationId, userId);
    if (conversation.type !== 'group')
      throw new BadRequestError('Keine Gruppenunterhaltung');
    if (!this.isAdmin(conversation, userId))
      throw new ForbiddenError('Nur Administratoren können Mitglieder befördern');
    const updated = await Conversation.findOneAndUpdate(
      {
        _id: conversationId,
        'members.userId': memberId,
      },
      { $set: { 'members.$.role': 'admin' }},
      { new: true }
    );

    if (!updated) throw new NotFoundError('Mitglied nicht gefunden');
    return updated.toJSON();
  }

  async demoteFromAdmin(userId: string, conversationId: string, memberId: string) {
    const conversation = await this.getConversation(conversationId, userId);
    if (conversation.type !== 'group')
      throw new BadRequestError('Keine Gruppenunterhaltung');
    if (!this.isAdmin(conversation, userId))
      throw new ForbiddenError('Nur Administratoren können Mitglieder reduzieren');
    if (userId === memberId)
      throw new BadRequestError('Kannst dich nicht selbst reduzieren');

    const updated = await Conversation.findOneAndUpdate(
      {
        _id: conversationId,
        'members.userId': memberId,
      },
      { $set: { 'members.$.role': 'member' }},
      { new: true }
    );

    if (!updated)
      throw new NotFoundError('Mitglied nicht gefunden');
    return updated.toJSON();
  }

  async archiveConversation(userId: string, conversationId: string) {
    const conversation = await this.getConversation(conversationId, userId);
    if (conversation.archivedBy.includes(userId))
      throw new BadRequestError('Bereits archiviert');
    await Conversation.findByIdAndUpdate(conversationId, {
      $push: { archivedBy: userId },
    });
  }

  async unarchiveConversation(userId: string, conversationId: string) {
    await Conversation.findByIdAndUpdate(conversationId, {
      $pull: { archivedBy: userId },
    });
  }

  async getConversation(conversationId: string, userId: string) {
    const conversation = await Conversation.findById(conversationId);
    if (!conversation)
      throw new NotFoundError('Unterhaltung nicht gefunden');
    if (!conversation.members.some((m) => m.userId === userId))
      throw new ForbiddenError('Du bist nicht Mitglied dieser Unterhaltung');
    return conversation.toJSON();
  }

  private isAdmin(conversation: any, userId: string): boolean {
    const member = conversation.members.find((m: any) => m.userId === userId);
    return member?.role === 'admin';
  }

  private async getUnreadCount(conversationId: string, userId: string): Promise<number> {
    const messages = await Message.find({
      conversationId,
      senderId: { $ne: userId },
      kind: { $ne: 'system' }
    });

    let unreadCount = 0;
    for (const msg of messages) {
      const userStatus = msg.statusByUser.find((s) => s.userId === userId);
      if (!userStatus || userStatus.status !== 'read') {
        unreadCount++;
      }
    }

    return unreadCount;
  }

  async leaveGroupConversation(userId: string, conversationId: string) {
    const conversation = await this.getConversation(conversationId, userId);
    if (conversation.type !== 'group')
      throw new BadRequestError('Keine Gruppenunterhaltung');

    const user = await User.findById(userId);
    const updated = await Conversation.findByIdAndUpdate(
        conversationId,
        { $pull: { members: { userId: userId } }},
        { new: true }
    );

    if (user) {
      await Message.create({
        conversationId,
        senderId: userId,
        kind: 'system',
        content: {
          systemMessage: `${user.username} hat die Gruppe verlassen`,
        },
        statusByUser: [],
      });
    }

    return updated?.toJSON();
  }
}


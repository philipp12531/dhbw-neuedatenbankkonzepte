import { Response, NextFunction } from 'express';
import { ConversationService } from '../services/ConversationService';
import { AuthRequest } from '../middlewares/auth';

const conversationService = new ConversationService();

export class ConversationController {
  async getConversations(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const archived = req.query.archived === 'true' ? true : req.query.archived === 'false' ? false : undefined;
      const conversations = await conversationService.getConversations(req.userId!, archived);
      res.json({ status: 'success', data: { conversations }});
    } catch (error) {
      next(error);
    }
  }

  async createDirectConversation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { userId } = req.body;
      const conversation = await conversationService.createDirectConversation(req.userId!, userId);
      res.status(201).json({ status: 'success', data: { conversation }});
    } catch (error) {
      next(error);
    }
  }

  async createGroup(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { title, memberIds, description } = req.body;
      const conversation = await conversationService.createGroup(
        req.userId!,
        title,
        memberIds,
        description
      );

      res.status(201).json({ status: 'success', data: { conversation } });
    } catch (error) {
      next(error);
    }
  }

  async updateGroup(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { title, description, imageUrl } = req.body;
      const conversation = await conversationService.updateGroup(req.userId!, id, {
        title,
        description,
        imageUrl,
      });
      res.json({ status: 'success', data: { conversation }});
    } catch (error) {
      next(error);
    }
  }

  async addMember(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      const conversation = await conversationService.addMember(req.userId!, id, userId);
      res.json({ status: 'success', data: { conversation } });
    } catch (error) {
      next(error);
    }
  }

  async removeMember(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id, userId } = req.params;
      const conversation = await conversationService.removeMember(req.userId!, id, userId);
      res.json({ status: 'success', data: { conversation } });
    } catch (error) {
      next(error);
    }
  }

  async promoteToAdmin(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id, userId } = req.params;
      const conversation = await conversationService.promoteToAdmin(req.userId!, id, userId);
      res.json({ status: 'success', data: { conversation } });
    } catch (error) {
      next(error);
    }
  }

  async demoteFromAdmin(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id, userId } = req.params;
      const conversation = await conversationService.demoteFromAdmin(req.userId!, id, userId);
      res.json({ status: 'success', data: { conversation }});
    } catch (error) {
      next(error);
    }
  }

  async archiveConversation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await conversationService.archiveConversation(req.userId!, id);
      res.json({ status: 'success', message: 'Unterhaltung archiviert'});
    } catch (error) {
      next(error);
    }
  }

  async unarchiveConversation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      await conversationService.unarchiveConversation(req.userId!, id);
      res.json({ status: 'success', message: 'Unterhaltung aus Archiv wiederhergestellt' });
    } catch (error) {
      next(error);
    }
  }

  async leaveGroupConversation(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const conversation = await conversationService.leaveGroupConversation(req.userId!, id);
      res.json({ status: 'success', data: { conversation } });
    } catch (error) {
      next(error);
    }
  }
}


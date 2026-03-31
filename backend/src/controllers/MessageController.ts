import { Response, NextFunction } from 'express';
import { MessageService } from '../services/MessageService';
import { AuthRequest } from '../middlewares/auth';

const messageService = new MessageService();

export class MessageController {
  async getMessages(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { cursor, limit } = req.query;

      const messages = await messageService.getMessages(
        req.userId!,
        id,
        cursor as string,
        limit ? parseInt(limit as string) : undefined
      );

      res.json({ status: 'success', data: { messages } });
    } catch (error) {
      next(error);
    }
  }

  async editMessage(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { content } = req.body;

      const message = await messageService.editMessage(req.userId!, id, content);
      res.json({ status: 'success', data: { message } });
    } catch (error) {
      next(error);
    }
  }
}


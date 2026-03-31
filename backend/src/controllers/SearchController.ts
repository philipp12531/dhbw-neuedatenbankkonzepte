import { Response, NextFunction } from 'express';
import { SearchService } from '../services/SearchService';
import { MessageService } from '../services/MessageService';
import { AuthRequest } from '../middlewares/auth';

const searchService = new SearchService();
const messageService = new MessageService();

export class SearchController {
  async searchUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { q } = req.query;
      const users = await searchService.searchUsers(q as string);
      res.json({ status: 'success', data: { users } });
    } catch (error) {
      next(error);
    }
  }

  async searchMessages(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { q } = req.query;
      const messages = await messageService.searchMessages(req.userId!, q as string);
      res.json({ status: 'success', data: { messages } });
    } catch (error) {
      next(error);
    }
  }
}


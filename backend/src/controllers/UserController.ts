import { Response, NextFunction } from 'express';
import { User } from '../models/User';
import { AuthRequest } from '../middlewares/auth';
import { NotFoundError } from '../utils/errors';

export class UserController {
  async getUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const user = await User.findById(id);

      if (!user)
        throw new NotFoundError('Benutzer nicht gefunden');

      res.json({ status: 'success', data: { user: user.toJSON() } });
    } catch (error) {
      next(error);
    }
  }

  async getUsers(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { userIds } = req.body;
      const users = await User.find({ _id: { $in: userIds } });
      res.json({ status: 'success', data: { users: users.map((u) => u.toJSON()) } });
    } catch (error) {
      next(error);
    }
  }
}


import { User } from '../models/User';

export class SearchService {
  async searchUsers(query: string, limit = 20) {
    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
      ],
    }).limit(limit);
    return users.map((u) => u.toJSON());
  }
}


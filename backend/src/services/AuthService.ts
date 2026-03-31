import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { RefreshToken } from '../models/RefreshToken';
import { config } from '../utils/config';
import { UnauthorizedError, ConflictError } from '../utils/errors';

const SALT_ROUNDS = 10;

export class AuthService {
  async register(username: string, email: string, password: string) {
    const existingUser = await User.findOne({ $or: [{ email }, { username }]});

    if (existingUser) {
      if (existingUser.email === email)
        throw new ConflictError('E-Mail ist bereits registriert');
      throw new ConflictError('Benutzername ist bereits vergeben');
    }
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      username,
      email,
      passwordHash,
    });

    const { accessToken, refreshToken } = await this.generateTokens(user._id.toString());
    return {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    };
  }

  async login(usernameOrEmail: string, password: string) {
    const user = await User.findOne({$or: [{ email: usernameOrEmail }, { username: usernameOrEmail }]});
    if (!user)
      throw new UnauthorizedError('Ungültige Anmeldedaten');

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid)
      throw new UnauthorizedError('Ungültige Anmeldedaten');

    user.lastSeenAt = new Date();
    await user.save();

    const { accessToken, refreshToken } = await this.generateTokens(user._id.toString());
    return {
      user: user.toJSON(),
      accessToken,
      refreshToken,
    };
  }

  async refreshAccessToken(refreshToken: string) {
    const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret) as { userId: string };
    const storedToken = await RefreshToken.findOne({ token: refreshToken });
    if (!storedToken || storedToken.expiresAt < new Date())
      throw new UnauthorizedError('Ungültige Refresh Token');

    const accessToken = jwt.sign({ userId: decoded.userId }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    } as jwt.SignOptions);

    return { accessToken };
  }

  async logout(refreshToken: string) {
    await RefreshToken.deleteOne({ token: refreshToken });
  }

  private async generateTokens(userId: string) {
    const accessToken = jwt.sign({ userId }, config.jwt.secret, {expiresIn: config.jwt.expiresIn} as jwt.SignOptions);
    const refreshToken = jwt.sign({ userId }, config.jwt.refreshSecret, {expiresIn: config.jwt.refreshExpiresIn} as jwt.SignOptions);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await RefreshToken.create({
      userId,
      token: refreshToken,
      expiresAt,
    });

    return { accessToken, refreshToken };
  }

  async getMe(userId: string) {
    const user = await User.findById(userId);
    if (!user)
      throw new UnauthorizedError('Benutzer nicht gefunden');
    return user.toJSON();
  }
}



import { createReadStream, existsSync, Stats } from 'node:fs';
import fs from 'node:fs';
import crypto from 'crypto';
import path from 'path';
import { Response } from 'express';
import { Conversation } from '../models/Conversation';
import { Message } from '../models/Message';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export class ImagingService {
  private escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private getImageReferenceRegex(uuid: string): RegExp {
    return new RegExp(`(?:^|/)${this.escapeRegex(uuid)}(?:$|[?.#])`);
  }

  async ensureImageAccess(userId: string, uuid: string): Promise<void> {
    const imageRefRegex = this.getImageReferenceRegex(uuid);
    const [messageConversationIds, conversationImageIds] = await Promise.all([
      Message.distinct('conversationId', { 'content.imageUrl': imageRefRegex }),
      Conversation.find({ imageUrl: imageRefRegex }).distinct('_id'),
    ]);

    const referencedConversationIds = [
      ...new Set([...messageConversationIds, ...conversationImageIds].map((id) => id.toString())),
    ];

    if (referencedConversationIds.length === 0)
      throw new NotFoundError('Bild nicht gefunden');

    const allowedConversation = await Conversation.exists({
      _id: { $in: referencedConversationIds },
      'members.userId': userId,
    });

    if (!allowedConversation)
      throw new ForbiddenError('Du bist nicht berechtigt, dieses Bild zu sehen');
  }

  async resolveImagePath(uploadDir: string, uuid: string): Promise<string> {
    const files = await fs.promises.readdir(uploadDir);
    const fileName = files.find((name) => name === uuid || name.startsWith(`${uuid}.`));

    if (!fileName)
      throw new NotFoundError('Bild nicht gefunden');
    return path.join(uploadDir, fileName);
  }

  async streamImage(fullPath: string, res: Response): Promise<void> {
    if (!existsSync(fullPath))
      throw new NotFoundError('Bild nicht gefunden');

    const meta: Stats = await fs.promises.stat(fullPath);
    const etag = crypto
      .createHash('sha1')
      .update(`${meta.size}:${meta.mtimeMs}`)
      .digest('hex');

    res.setHeader('Content-Type', 'image/webp');
    res.setHeader('Content-Length', meta.size);
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'private, max-age=60');

    const stream = createReadStream(fullPath);
    stream.pipe(res);
  }

}
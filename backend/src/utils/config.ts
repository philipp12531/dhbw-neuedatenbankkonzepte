export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/chatdb',
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your-refresh-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  cors: {
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean)
      : ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:5137'],
  },
  logging: {
    level:
      process.env.LOG_LEVEL ||
      (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
    socketVerbose: process.env.SOCKET_VERBOSE_LOGS === 'true',
  },
  socket: {
    messageBatchWindowMs: parseInt(process.env.SOCKET_MESSAGE_BATCH_WINDOW_MS || '120', 10),
    messageBatchMaxSize: parseInt(process.env.SOCKET_MESSAGE_BATCH_MAX_SIZE || '50', 10),
    statusFlushWindowMs: parseInt(process.env.SOCKET_STATUS_FLUSH_WINDOW_MS || '150', 10),
    unreadDebounceMs: parseInt(process.env.SOCKET_UNREAD_DEBOUNCE_MS || '400', 10),
  },
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880'),
    uploadDir: process.env.UPLOAD_DIR || './uploads',
  },
};


import path from 'path';
import swaggerJSDoc, { type Options } from 'swagger-jsdoc';
import { config } from '../utils/config';

const apiBaseUrl = process.env.API_BASE_URL || `http://localhost:${config.port}/`;

const options: Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Chat API',
      version: '1.0.0',
      description: 'API-Dokumentation für das Chat-Backend.',
    },
    servers: [
      {
        url: apiBaseUrl,
        description: 'Backend API',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Systemstatus' },
      { name: 'Auth', description: 'Authentifizierung' },
      { name: 'Conversations', description: 'Unterhaltungen' },
      { name: 'Messages', description: 'Nachrichten' },
      { name: 'Search', description: 'Suche' },
      { name: 'Upload', description: 'Dateiupload' },
      { name: 'Users', description: 'Benutzer' },
    ],
  },
  apis: [
    path.join(process.cwd(), 'src/**/*.ts'),
    path.join(process.cwd(), 'dist/**/*.js'),
  ],
};

export const swaggerSpec = swaggerJSDoc(options);


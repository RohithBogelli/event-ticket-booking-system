import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { AuthController } from './controllers/auth.controller.js';
import { errorHandler } from './middleware/error.middleware.js';
import { UserRepository } from './repositories/user.repository.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { AuthService } from './services/auth.service.js';

export interface AppOptions {
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
}

/**
 * Composes the Express application with injected SQLite database and configuration.
 */
export function createApp(db: DatabaseSync, options: AppOptions): Express {
  const app = express();

  app.use(cors({ origin: options.corsOrigin === '*' ? true : options.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const userRepository = new UserRepository(db);
  const authService = new AuthService(userRepository, options.jwtSecret, options.jwtExpiresIn);
  const authController = new AuthController(authService);

  app.use('/api/auth', createAuthRouter(authController));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);
  return app;
}

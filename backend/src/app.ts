import cors from 'cors';
import express, { Express } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { AuthController } from './controllers/auth.controller.js';
import { BookingController } from './controllers/booking.controller.js';
import { EventController } from './controllers/event.controller.js';
import { requireAuth } from './middleware/auth.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { BookingRepository } from './repositories/booking.repository.js';
import { EventRepository } from './repositories/event.repository.js';
import { UserRepository } from './repositories/user.repository.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createBookingRouter } from './routes/booking.routes.js';
import { createEventRouter } from './routes/event.routes.js';
import { AuthService } from './services/auth.service.js';
import { BookingService } from './services/booking.service.js';
import { EventService } from './services/event.service.js';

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
  const eventRepository = new EventRepository(db);
  const bookingRepository = new BookingRepository(db);

  const authService = new AuthService(userRepository, options.jwtSecret, options.jwtExpiresIn);
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  const authController = new AuthController(authService);
  const eventController = new EventController(eventService);
  const bookingController = new BookingController(bookingService);
  const authenticate = requireAuth(options.jwtSecret);

  app.use('/api/auth', createAuthRouter(authController));
  app.use('/api/events', createEventRouter(eventController, bookingController, authenticate));
  app.use('/api/bookings', createBookingRouter(bookingController, authenticate));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);
  return app;
}

import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

/**
 * Application environment configuration.
 */
export interface EnvConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  dbPath: string;
  corsOrigin: string;
}

export function loadEnvConfig(): EnvConfig {
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-event-booking-secret-key',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    dbPath: path.resolve(process.cwd(), process.env.DB_PATH ?? './data/event_booking.sqlite'),
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  };
}

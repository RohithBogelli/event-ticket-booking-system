import { createApp } from './app.js';
import { loadEnvConfig } from './config/env.js';
import { createDatabaseConnection } from './db/connection.js';
import { seedDatabase } from './db/seed.js';

async function bootstrap(): Promise<void> {
  const config = loadEnvConfig();
  const db = createDatabaseConnection(config.dbPath);

  await seedDatabase(db);

  const app = createApp(db, {
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
    corsOrigin: config.corsOrigin,
  });

  app.listen(config.port, () => {
    console.log(`Event Ticket Booking API running on http://localhost:${config.port}`);
    console.log(`SQLite database persisted at ${config.dbPath}`);
  });
}

bootstrap().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});

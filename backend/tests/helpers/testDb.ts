import fs from 'fs';
import os from 'os';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { createDatabaseConnection } from '../../src/db/connection.js';

export interface TestDbContext {
  db: DatabaseSync;
  dbPath: string;
  cleanup: () => void;
}

/**
 * Creates a real temporary SQLite database file on disk for isolated tests.
 */
export function createTestDb(): TestDbContext {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(tempDir, 'test.sqlite');
  const db = createDatabaseConnection(dbPath);

  return {
    db,
    dbPath,
    cleanup: () => {
      try {
        db.close();
      } catch {
        // Ignore if already closed
      }
      fs.rmSync(tempDir, { recursive: true, force: true });
    },
  };
}

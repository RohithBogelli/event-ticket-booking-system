import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../../src/db/seed.js';
import { EventRepository } from '../../src/repositories/event.repository.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { createTestDb, TestDbContext } from '../helpers/testDb.js';

describe('seedDatabase (Unit)', () => {
  let ctx: TestDbContext;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('seeds admin, demo user, and sample events idempotently', async () => {
    await seedDatabase(ctx.db);
    await seedDatabase(ctx.db);

    const userRepo = new UserRepository(ctx.db);
    const eventRepo = new EventRepository(ctx.db);

    const admin = userRepo.findByEmail('admin@eventbook.com');
    const demoUser = userRepo.findByEmail('alex@eventbook.com');
    const events = eventRepo.findUpcoming(new Date(0).toISOString());

    expect(admin?.role).toBe('admin');
    expect(demoUser?.role).toBe('user');
    expect(events).toHaveLength(6);
  });
});

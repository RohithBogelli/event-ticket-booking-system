import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createTestDb, TestDbContext } from '../helpers/testDb.js';

describe('Auth API (Integration)', () => {
  let ctx: TestDbContext;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('POST /api/auth/register registers a user and returns 201 with token', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jane Doe', email: 'jane@example.com', password: 'Password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTypeOf('string');
    expect(res.body.user).toMatchObject({
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'user',
    });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/register rejects duplicate emails with 409', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jane Doe', email: 'jane@example.com', password: 'Password123' });

    const dup = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jane Two', email: 'jane@example.com', password: 'Password123' });

    expect(dup.status).toBe(409);
    expect(dup.body.error).toBeTruthy();
  });

  it('POST /api/auth/login authenticates valid user and rejects invalid password', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Jane Doe', email: 'jane@example.com', password: 'Password123' });

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'Password123' });

    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTypeOf('string');

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'WrongPassword' });

    expect(bad.status).toBe(401);
  });
});

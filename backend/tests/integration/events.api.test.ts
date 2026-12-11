import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { createTestDb, TestDbContext } from '../helpers/testDb.js';

describe('Events API (Integration)', () => {
  let ctx: TestDbContext;
  let adminToken: string;
  let userToken: string;

  const futureIso = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestDb();
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    const userRepo = new UserRepository(ctx.db);
    const adminHash = await bcrypt.hash('AdminPass123', 10);
    userRepo.create({
      name: 'Admin User',
      email: 'admin@example.com',
      passwordHash: adminHash,
      role: 'admin',
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: 'AdminPass123' });
    adminToken = adminLogin.body.token;

    const userReg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Regular User', email: 'user@example.com', password: 'UserPass123' });
    userToken = userReg.body.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('rejects unauthenticated requests to /api/events with 401', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('enforces admin-only RBAC on POST, PUT, DELETE /api/events and add-seats', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    const createAsUser = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: 'USER-TRY',
        name: 'Unauthorized Event',
        venue: 'Hall',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 50,
        seatsAvailable: 100,
      });
    expect(createAsUser.status).toBe(403);

    const createAsAdmin = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'LIVE-2027',
        name: 'Symphony Gala',
        venue: 'Grand Opera House',
        category: 'concert',
        dateTime: futureIso(5),
        ticketPrice: 75,
        seatsAvailable: 120,
      });
    expect(createAsAdmin.status).toBe(201);
    const eventId = createAsAdmin.body.event.id;

    const putAsUser = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(putAsUser.status).toBe(403);

    const addSeatsAsUser = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 25 });
    expect(addSeatsAsUser.status).toBe(403);

    const delAsUser = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(delAsUser.status).toBe(403);
  });

  it('supports full admin CRUD + add-seats and authenticated user listing/search', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'TECH-500',
        name: 'Cloud Native Expo',
        venue: 'Convention Plaza',
        category: 'conference',
        dateTime: futureIso(8),
        ticketPrice: 120,
        seatsAvailable: 50,
      });
    expect(created.status).toBe(201);
    const id = created.body.event.id;

    const dup = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'TECH-500',
        name: 'Duplicate Code',
        venue: 'Other',
        category: 'conference',
        dateTime: futureIso(9),
        ticketPrice: 90,
        seatsAvailable: 40,
      });
    expect(dup.status).toBe(409);

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.events).toHaveLength(1);

    const searchRes = await request(app)
      .get('/api/events/search?category=conference&minPrice=100&maxPrice=150')
      .set('Authorization', `Bearer ${userToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.events).toHaveLength(1);

    const addSeatsRes = await request(app)
      .post(`/api/events/${id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(addSeatsRes.status).toBe(200);
    expect(addSeatsRes.body.event.seatsAvailable).toBe(100);

    const updateRes = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 140, venue: 'Convention Plaza Hall B' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.event.ticketPrice).toBe(140);

    const delRes = await request(app)
      .delete(`/api/events/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);

    const listAfterDel = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listAfterDel.body.events).toHaveLength(0);
  });
});

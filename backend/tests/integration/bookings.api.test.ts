import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { EventRepository } from '../../src/repositories/event.repository.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { createTestDb, TestDbContext } from '../helpers/testDb.js';

describe('Bookings API (Integration)', () => {
  let ctx: TestDbContext;
  let adminToken: string;
  let aliceToken: string;
  let bobToken: string;

  const futureIso = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestDb();
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    const userRepo = new UserRepository(ctx.db);
    const adminHash = await bcrypt.hash('AdminPass123', 10);
    userRepo.create({
      name: 'Admin',
      email: 'admin@example.com',
      passwordHash: adminHash,
      role: 'admin',
    });

    adminToken = (
      await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@example.com', password: 'AdminPass123' })
    ).body.token;

    aliceToken = (
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Alice', email: 'alice@example.com', password: 'Password123' })
    ).body.token;

    bobToken = (
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Bob', email: 'bob@example.com', password: 'Password123' })
    ).body.token;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('books tickets, enforces ticket rules, lists /api/bookings/me, and cancels cleanly', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });

    const createEvent = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FEST-2027',
        name: 'Summer Beats Festival',
        venue: 'Open Grounds',
        category: 'concert',
        dateTime: futureIso(14),
        ticketPrice: 75,
        seatsAvailable: 10,
      });
    const eventId = createEvent.body.event.id;

    // Invalid ticket count (> available)
    const tooMany = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 15 });
    expect(tooMany.status).toBe(400);

    // Valid booking
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking.tickets).toBe(2);
    expect(bookRes.body.booking.totalPrice).toBe(150);
    expect(bookRes.body.booking.status).toBe('confirmed');
    expect(bookRes.body.event.seatsAvailable).toBe(8);
    const bookingId = bookRes.body.booking.id;

    // Alice sees her booking; Bob sees none
    const aliceBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceBookings.status).toBe(200);
    expect(aliceBookings.body.bookings).toHaveLength(1);
    expect(aliceBookings.body.bookings[0].event.eventCode).toBe('FEST-2027');

    const bobBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobBookings.status).toBe(200);
    expect(bobBookings.body.bookings).toHaveLength(0);

    // Bob cannot cancel Alice's booking
    const bobCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(bobCancel.status).toBe(403);

    // Alice cancels her booking -> seats restored
    const aliceCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(aliceCancel.status).toBe(200);
    expect(aliceCancel.body.booking.status).toBe('cancelled');
    expect(aliceCancel.body.event.seatsAvailable).toBe(10);

    // Double cancellation rejected
    const cancelAgain = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(cancelAgain.status).toBe(400);
  });

  it('rejects booking past events via API', async () => {
    const app = createApp(ctx.db, { jwtSecret: 'test-secret', jwtExpiresIn: '1h', corsOrigin: '*' });
    const eventRepo = new EventRepository(ctx.db);
    const past = eventRepo.create({
      eventCode: 'OLD-1',
      name: 'Past Event',
      venue: 'Old Venue',
      category: 'sports',
      dateTime: futureIso(-2),
      ticketPrice: 50,
      seatsAvailable: 20,
    });

    const res = await request(app)
      .post(`/api/events/${past.id}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(400);
  });
});

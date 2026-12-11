import bcrypt from 'bcryptjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ForbiddenError, NotFoundError, ValidationError } from '../../src/domain/errors.js';
import { BookingRepository } from '../../src/repositories/booking.repository.js';
import { EventRepository } from '../../src/repositories/event.repository.js';
import { UserRepository } from '../../src/repositories/user.repository.js';
import { BookingService } from '../../src/services/booking.service.js';
import { createTestDb, TestDbContext } from '../helpers/testDb.js';

describe('BookingService (Unit)', () => {
  let ctx: TestDbContext;
  let userRepo: UserRepository;
  let eventRepo: EventRepository;
  let bookingService: BookingService;
  let userId: string;
  let otherUserId: string;

  const futureIso = (hoursAhead: number) =>
    new Date(Date.now() + hoursAhead * 60 * 60 * 1000).toISOString();

  beforeEach(async () => {
    ctx = createTestDb();
    userRepo = new UserRepository(ctx.db);
    eventRepo = new EventRepository(ctx.db);
    const bookingRepo = new BookingRepository(ctx.db);
    bookingService = new BookingService(bookingRepo, eventRepo);

    const hash = await bcrypt.hash('Pass1234', 10);
    userId = userRepo.create({
      name: 'Alice',
      email: 'alice@example.com',
      passwordHash: hash,
      role: 'user',
    }).id;
    otherUserId = userRepo.create({
      name: 'Bob',
      email: 'bob@example.com',
      passwordHash: hash,
      role: 'user',
    }).id;
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('books tickets atomically, records totalPrice snapshot, and decrements seats', () => {
    const event = eventRepo.create({
      eventCode: 'SHOW-1',
      name: 'Acoustic Night',
      venue: 'Indie Lounge',
      category: 'concert',
      dateTime: futureIso(48),
      ticketPrice: 49.99,
      seatsAvailable: 10,
    });

    const result = bookingService.bookTickets(userId, event.id, 3);

    expect(result.booking.userId).toBe(userId);
    expect(result.booking.eventId).toBe(event.id);
    expect(result.booking.tickets).toBe(3);
    expect(result.booking.totalPrice).toBe(149.97);
    expect(result.booking.status).toBe('confirmed');
    expect(result.booking.bookedAt).toBeTruthy();
    expect(result.event.seatsAvailable).toBe(7);

    // Price change afterwards must not alter existing booking totalPrice
    eventRepo.update(event.id, { ticketPrice: 100 });
    const myBookings = bookingService.getMyBookings(userId);
    expect(myBookings[0].totalPrice).toBe(149.97);
  });

  it('rejects invalid ticket counts without altering available seats', () => {
    const event = eventRepo.create({
      eventCode: 'SHOW-2',
      name: 'Theater Play',
      venue: 'Royal Stage',
      category: 'theatre',
      dateTime: futureIso(24),
      ticketPrice: 30,
      seatsAvailable: 5,
    });

    expect(() => bookingService.bookTickets(userId, event.id, 0)).toThrow(ValidationError);
    expect(() => bookingService.bookTickets(userId, event.id, -2)).toThrow(ValidationError);
    expect(() => bookingService.bookTickets(userId, event.id, 1.5)).toThrow(ValidationError);
    expect(() => bookingService.bookTickets(userId, event.id, 6)).toThrow(ValidationError);

    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(5);
  });

  it('rejects booking an event whose dateTime has already passed', () => {
    const pastEvent = eventRepo.create({
      eventCode: 'PAST-99',
      name: 'Yesterday Concert',
      venue: 'Old Club',
      category: 'concert',
      dateTime: futureIso(-2),
      ticketPrice: 40,
      seatsAvailable: 20,
    });

    expect(() => bookingService.bookTickets(userId, pastEvent.id, 2)).toThrow(ValidationError);
    expect(eventRepo.findById(pastEvent.id)?.seatsAvailable).toBe(20);
  });

  it('throws NotFoundError when booking a nonexistent event', () => {
    expect(() => bookingService.bookTickets(userId, 'nonexistent-event', 1)).toThrow(NotFoundError);
  });

  it('cancels a booking for its owner before event starts and restores seats', () => {
    const event = eventRepo.create({
      eventCode: 'CAN-1',
      name: 'Tech Talk',
      venue: 'Auditorium',
      category: 'conference',
      dateTime: futureIso(72),
      ticketPrice: 25,
      seatsAvailable: 10,
    });

    const { booking } = bookingService.bookTickets(userId, event.id, 4);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(6);

    const cancelled = bookingService.cancelBooking(userId, booking.id);
    expect(cancelled.booking.status).toBe('cancelled');
    expect(cancelled.event.seatsAvailable).toBe(10);
  });

  it('forbids another user from cancelling someone else booking', () => {
    const event = eventRepo.create({
      eventCode: 'CAN-2',
      name: 'Match Day',
      venue: 'City Stadium',
      category: 'sports',
      dateTime: futureIso(48),
      ticketPrice: 60,
      seatsAvailable: 15,
    });

    const { booking } = bookingService.bookTickets(userId, event.id, 2);
    expect(() => bookingService.cancelBooking(otherUserId, booking.id)).toThrow(ForbiddenError);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(13);
  });

  it('rejects cancelling a booking twice without double-restoring seats', () => {
    const event = eventRepo.create({
      eventCode: 'CAN-3',
      name: 'Opera Gala',
      venue: 'Grand Hall',
      category: 'theatre',
      dateTime: futureIso(48),
      ticketPrice: 80,
      seatsAvailable: 10,
    });

    const { booking } = bookingService.bookTickets(userId, event.id, 3);
    bookingService.cancelBooking(userId, booking.id);

    expect(() => bookingService.cancelBooking(userId, booking.id)).toThrow(ValidationError);
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(10);
  });

  it('rejects cancelling a booking once the event has started', () => {
    const event = eventRepo.create({
      eventCode: 'CAN-4',
      name: 'Imminent Show',
      venue: 'Stage 1',
      category: 'concert',
      dateTime: futureIso(1),
      ticketPrice: 50,
      seatsAvailable: 10,
    });

    const bookingTime = new Date();
    const { booking } = bookingService.bookTickets(userId, event.id, 2, bookingTime);

    const afterStart = new Date(Date.now() + 2 * 60 * 60 * 1000);
    expect(() => bookingService.cancelBooking(userId, booking.id, afterStart)).toThrow(
      ValidationError
    );
    expect(eventRepo.findById(event.id)?.seatsAvailable).toBe(8);
  });
});

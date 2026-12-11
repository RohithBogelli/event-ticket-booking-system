import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ConflictError, NotFoundError, ValidationError } from '../../src/domain/errors.js';
import { EventRepository } from '../../src/repositories/event.repository.js';
import { EventService } from '../../src/services/event.service.js';
import { createTestDb, TestDbContext } from '../helpers/testDb.js';

describe('EventService (Unit)', () => {
  let ctx: TestDbContext;
  let eventService: EventService;

  const futureIso = (daysAhead: number) =>
    new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    ctx = createTestDb();
    eventService = new EventService(new EventRepository(ctx.db));
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('creates an event with unique eventCode and normalizes fields', () => {
    const event = eventService.createEvent({
      eventCode: 'conf-2027',
      name: '  TypeScript Summit  ',
      venue: 'Bengaluru Convention Center',
      category: 'conference',
      dateTime: futureIso(10),
      ticketPrice: 99.5,
      seatsAvailable: 200,
    });

    expect(event.id).toBeTruthy();
    expect(event.eventCode).toBe('CONF-2027');
    expect(event.name).toBe('TypeScript Summit');
    expect(event.ticketPrice).toBe(99.5);
    expect(event.seatsAvailable).toBe(200);
  });

  it('rejects creating a second event with a duplicate eventCode', () => {
    eventService.createEvent({
      eventCode: 'EVT-100',
      name: 'Jazz Night',
      venue: 'Blue Note',
      category: 'concert',
      dateTime: futureIso(5),
      ticketPrice: 45,
      seatsAvailable: 80,
    });

    expect(() =>
      eventService.createEvent({
        eventCode: 'evt-100',
        name: 'Rock Night',
        venue: 'Red Arena',
        category: 'concert',
        dateTime: futureIso(7),
        ticketPrice: 55,
        seatsAvailable: 100,
      })
    ).toThrow(ConflictError);
  });

  it('validates negative price, non-integer seats, or invalid dateTime', () => {
    expect(() =>
      eventService.createEvent({
        eventCode: 'BAD-1',
        name: 'Bad Price',
        venue: 'Hall',
        category: 'theatre',
        dateTime: futureIso(3),
        ticketPrice: -10,
        seatsAvailable: 10,
      })
    ).toThrow(ValidationError);

    expect(() =>
      eventService.createEvent({
        eventCode: 'BAD-2',
        name: 'Bad Seats',
        venue: 'Hall',
        category: 'theatre',
        dateTime: futureIso(3),
        ticketPrice: 20,
        seatsAvailable: 5.5,
      })
    ).toThrow(ValidationError);

    expect(() =>
      eventService.createEvent({
        eventCode: 'BAD-3',
        name: 'Bad Date',
        venue: 'Hall',
        category: 'theatre',
        dateTime: 'not-a-date',
        ticketPrice: 20,
        seatsAvailable: 10,
      })
    ).toThrow(ValidationError);
  });

  it('lists only upcoming events sorted chronologically', () => {
    const pastEvent = eventService.createEvent({
      eventCode: 'PAST-1',
      name: 'Past Show',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      ticketPrice: 25,
      seatsAvailable: 20,
    });
    const later = eventService.createEvent({
      eventCode: 'FUT-2',
      name: 'Later Show',
      venue: 'Grand Hall',
      category: 'concert',
      dateTime: futureIso(12),
      ticketPrice: 60,
      seatsAvailable: 50,
    });
    const sooner = eventService.createEvent({
      eventCode: 'FUT-1',
      name: 'Sooner Show',
      venue: 'City Arena',
      category: 'sports',
      dateTime: futureIso(2),
      ticketPrice: 40,
      seatsAvailable: 50,
    });

    const upcoming = eventService.listUpcomingEvents();
    expect(upcoming.map((e) => e.id)).toEqual([sooner.id, later.id]);
    expect(upcoming.find((e) => e.id === pastEvent.id)).toBeUndefined();
  });

  it('searches events by name, venue, category, date range, and price range', () => {
    eventService.createEvent({
      eventCode: 'CON-1',
      name: 'Indie Rock Live',
      venue: 'Echo Arena',
      category: 'concert',
      dateTime: futureIso(4),
      ticketPrice: 50,
      seatsAvailable: 100,
    });
    eventService.createEvent({
      eventCode: 'TEC-1',
      name: 'AI Builders Conf',
      venue: 'Tech Hub',
      category: 'conference',
      dateTime: futureIso(10),
      ticketPrice: 150,
      seatsAvailable: 300,
    });
    eventService.createEvent({
      eventCode: 'SPO-1',
      name: 'Champions Final',
      venue: 'Echo Stadium',
      category: 'sports',
      dateTime: futureIso(20),
      ticketPrice: 120,
      seatsAvailable: 500,
    });

    expect(eventService.searchEvents({ name: 'Indie' })).toHaveLength(1);
    expect(eventService.searchEvents({ venue: 'Echo' })).toHaveLength(2);
    expect(eventService.searchEvents({ category: 'conference' })).toHaveLength(1);
    expect(eventService.searchEvents({ minPrice: 100, maxPrice: 160 })).toHaveLength(2);
    expect(
      eventService.searchEvents({
        startDate: futureIso(8),
        endDate: futureIso(15),
      })
    ).toHaveLength(1);
  });

  it('updates event while allowing same eventCode but rejecting another event code collision', () => {
    const e1 = eventService.createEvent({
      eventCode: 'E-1',
      name: 'Event One',
      venue: 'Venue A',
      category: 'concert',
      dateTime: futureIso(3),
      ticketPrice: 30,
      seatsAvailable: 50,
    });
    eventService.createEvent({
      eventCode: 'E-2',
      name: 'Event Two',
      venue: 'Venue B',
      category: 'sports',
      dateTime: futureIso(6),
      ticketPrice: 40,
      seatsAvailable: 50,
    });

    const updatedSameCode = eventService.updateEvent(e1.id, {
      eventCode: 'E-1',
      name: 'Event One Updated',
      ticketPrice: 35,
    });
    expect(updatedSameCode.name).toBe('Event One Updated');
    expect(updatedSameCode.ticketPrice).toBe(35);

    expect(() => eventService.updateEvent(e1.id, { eventCode: 'E-2' })).toThrow(ConflictError);
    expect(() => eventService.updateEvent('missing-id', { name: 'Nope' })).toThrow(NotFoundError);
  });

  it('deletes an event and throws NotFoundError for unknown id', () => {
    const e1 = eventService.createEvent({
      eventCode: 'DEL-1',
      name: 'Temp Event',
      venue: 'Hall',
      category: 'theatre',
      dateTime: futureIso(5),
      ticketPrice: 20,
      seatsAvailable: 10,
    });

    eventService.deleteEvent(e1.id);
    expect(eventService.listUpcomingEvents()).toHaveLength(0);
    expect(() => eventService.deleteEvent(e1.id)).toThrow(NotFoundError);
  });

  it('adds seats to an event and validates positive whole integer', () => {
    const e1 = eventService.createEvent({
      eventCode: 'SEAT-1',
      name: 'Seat Event',
      venue: 'Hall',
      category: 'conference',
      dateTime: futureIso(5),
      ticketPrice: 25,
      seatsAvailable: 10,
    });

    const updated = eventService.addSeats(e1.id, 50);
    expect(updated.seatsAvailable).toBe(60);

    expect(() => eventService.addSeats(e1.id, 0)).toThrow(ValidationError);
    expect(() => eventService.addSeats(e1.id, -5)).toThrow(ValidationError);
    expect(() => eventService.addSeats(e1.id, 2.5)).toThrow(ValidationError);
    expect(() => eventService.addSeats('unknown', 10)).toThrow(NotFoundError);
  });
});

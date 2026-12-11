import crypto from 'crypto';
import { DatabaseSync } from 'node:sqlite';
import { ForbiddenError, NotFoundError, ValidationError } from '../domain/errors.js';
import { IBookingRepository } from '../domain/interfaces.js';
import { BookingEntity, BookingStatus, BookingWithEvent, EventEntity } from '../domain/types.js';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

interface BookingJoinedRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: string;
  event_date_time: string;
  event_ticket_price: number;
}

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

/**
 * SQLite-backed implementation of IBookingRepository with atomic seat transactions.
 */
export class BookingRepository implements IBookingRepository {
  constructor(private readonly db: DatabaseSync) {}

  findById(id: string): BookingEntity | undefined {
    const row = this.db
      .prepare('SELECT * FROM bookings WHERE id = ?')
      .get(id) as BookingRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findByUserIdWithEvents(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT
          b.id, b.user_id, b.event_id, b.tickets, b.total_price, b.booked_at, b.status,
          e.event_code, e.name AS event_name, e.venue AS event_venue,
          e.category AS event_category, e.date_time AS event_date_time,
          e.ticket_price AS event_ticket_price
        FROM bookings b
        INNER JOIN events e ON b.event_id = e.id
        WHERE b.user_id = ?
        ORDER BY b.booked_at DESC`
      )
      .all(userId) as unknown as BookingJoinedRow[];

    return rows.map((row) => ({
      ...this.mapRow(row),
      event: {
        id: row.event_id,
        eventCode: row.event_code,
        name: row.event_name,
        venue: row.event_venue,
        category: row.event_category,
        dateTime: row.event_date_time,
        ticketPrice: row.event_ticket_price,
      },
    }));
  }

  createBookingAtomic(params: {
    userId: string;
    eventId: string;
    tickets: number;
    nowIso: string;
  }): { booking: BookingEntity; event: EventEntity } {
    return this.runInTransaction(() => {
      const eventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(params.eventId) as EventRow | undefined;

      if (!eventRow) {
        throw new NotFoundError('Event not found');
      }

      if (eventRow.date_time <= params.nowIso) {
        throw new ValidationError('Cannot book tickets for an event that has already started or passed');
      }

      if (params.tickets > eventRow.seats_available) {
        throw new ValidationError(
          `Only ${eventRow.seats_available} seat(s) available for this event`
        );
      }

      const updatedSeats = eventRow.seats_available - params.tickets;
      this.db
        .prepare('UPDATE events SET seats_available = ?, updated_at = ? WHERE id = ?')
        .run(updatedSeats, params.nowIso, params.eventId);

      const bookingId = crypto.randomUUID();
      const totalPrice = Math.round(eventRow.ticket_price * params.tickets * 100) / 100;

      this.db
        .prepare(
          `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          bookingId,
          params.userId,
          params.eventId,
          params.tickets,
          totalPrice,
          params.nowIso,
          'confirmed'
        );

      const updatedEventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(params.eventId) as EventRow;

      return {
        booking: {
          id: bookingId,
          userId: params.userId,
          eventId: params.eventId,
          tickets: params.tickets,
          totalPrice,
          bookedAt: params.nowIso,
          status: 'confirmed',
        },
        event: this.mapEventRow(updatedEventRow),
      };
    });
  }

  cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    nowIso: string;
  }): { booking: BookingEntity; event: EventEntity } {
    return this.runInTransaction(() => {
      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(params.bookingId) as BookingRow | undefined;

      if (!bookingRow) {
        throw new NotFoundError('Booking not found');
      }

      if (bookingRow.user_id !== params.userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (bookingRow.status === 'cancelled') {
        throw new ValidationError('Booking has already been cancelled');
      }

      const eventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(bookingRow.event_id) as EventRow | undefined;

      if (!eventRow) {
        throw new NotFoundError('Associated event not found');
      }

      if (eventRow.date_time <= params.nowIso) {
        throw new ValidationError('Cannot cancel a booking after the event has started');
      }

      this.db
        .prepare('UPDATE bookings SET status = ? WHERE id = ?')
        .run('cancelled', params.bookingId);

      this.db
        .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
        .run(bookingRow.tickets, params.nowIso, bookingRow.event_id);

      const updatedEventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(bookingRow.event_id) as EventRow;

      return {
        booking: {
          ...this.mapRow(bookingRow),
          status: 'cancelled',
        },
        event: this.mapEventRow(updatedEventRow),
      };
    });
  }

  private runInTransaction<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  private mapRow(row: BookingRow): BookingEntity {
    return {
      id: row.id,
      userId: row.user_id,
      eventId: row.event_id,
      tickets: row.tickets,
      totalPrice: row.total_price,
      bookedAt: row.booked_at,
      status: row.status,
    };
  }

  private mapEventRow(row: EventRow): EventEntity {
    return {
      id: row.id,
      eventCode: row.event_code,
      name: row.name,
      venue: row.venue,
      category: row.category,
      dateTime: row.date_time,
      ticketPrice: row.ticket_price,
      seatsAvailable: row.seats_available,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}

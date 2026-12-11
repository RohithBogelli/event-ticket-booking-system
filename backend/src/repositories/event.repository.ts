import crypto from 'crypto';
import { DatabaseSync, SQLInputValue } from 'node:sqlite';
import { IEventRepository } from '../domain/interfaces.js';
import { CreateEventInput, EventEntity, EventSearchCriteria, UpdateEventInput } from '../domain/types.js';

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
 * SQLite-backed implementation of IEventRepository.
 */
export class EventRepository implements IEventRepository {
  constructor(private readonly db: DatabaseSync) {}

  findUpcoming(nowIso: string): EventEntity[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(nowIso) as unknown as EventRow[];

    return rows.map((row) => this.mapRow(row));
  }

  findById(id: string): EventEntity | undefined {
    const row = this.db
      .prepare('SELECT * FROM events WHERE id = ?')
      .get(id) as EventRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  findByCode(eventCode: string): EventEntity | undefined {
    const normalized = eventCode.trim().toUpperCase();
    const row = this.db
      .prepare('SELECT * FROM events WHERE UPPER(event_code) = ?')
      .get(normalized) as EventRow | undefined;

    return row ? this.mapRow(row) : undefined;
  }

  search(criteria: EventSearchCriteria, nowIso: string): EventEntity[] {
    const conditions: string[] = ['date_time > ?'];
    const params: SQLInputValue[] = [nowIso];

    if (criteria.name) {
      conditions.push('LOWER(name) LIKE ?');
      params.push(`%${criteria.name.toLowerCase()}%`);
    }
    if (criteria.venue) {
      conditions.push('LOWER(venue) LIKE ?');
      params.push(`%${criteria.venue.toLowerCase()}%`);
    }
    if (criteria.category) {
      conditions.push('LOWER(category) = ?');
      params.push(criteria.category.toLowerCase());
    }
    if (criteria.startDate) {
      conditions.push('date_time >= ?');
      params.push(criteria.startDate);
    }
    if (criteria.endDate) {
      conditions.push('date_time <= ?');
      params.push(criteria.endDate);
    }
    if (criteria.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(criteria.minPrice);
    }
    if (criteria.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(criteria.maxPrice);
    }

    const sql = `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY date_time ASC`;
    const rows = this.db.prepare(sql).all(...params) as unknown as EventRow[];
    return rows.map((row) => this.mapRow(row));
  }

  create(input: CreateEventInput): EventEntity {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        input.eventCode,
        input.name,
        input.venue,
        input.category,
        input.dateTime,
        input.ticketPrice,
        input.seatsAvailable,
        now,
        now
      );

    return {
      id,
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: now,
      updatedAt: now,
    };
  }

  update(id: string, input: UpdateEventInput): EventEntity | undefined {
    const existing = this.findById(id);
    if (!existing) {
      return undefined;
    }

    const updated: EventEntity = {
      ...existing,
      eventCode: input.eventCode ?? existing.eventCode,
      name: input.name ?? existing.name,
      venue: input.venue ?? existing.venue,
      category: input.category ?? existing.category,
      dateTime: input.dateTime ?? existing.dateTime,
      ticketPrice: input.ticketPrice ?? existing.ticketPrice,
      seatsAvailable: input.seatsAvailable ?? existing.seatsAvailable,
      updatedAt: new Date().toISOString(),
    };

    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?, ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        updated.eventCode,
        updated.name,
        updated.venue,
        updated.category,
        updated.dateTime,
        updated.ticketPrice,
        updated.seatsAvailable,
        updated.updatedAt,
        id
      );

    return updated;
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return Number(result.changes) > 0;
  }

  addSeats(id: string, seats: number): EventEntity | undefined {
    const now = new Date().toISOString();
    const result = this.db
      .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
      .run(seats, now, id);

    if (Number(result.changes) === 0) {
      return undefined;
    }
    return this.findById(id);
  }

  private mapRow(row: EventRow): EventEntity {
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

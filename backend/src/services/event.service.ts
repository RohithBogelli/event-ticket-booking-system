import { ConflictError, NotFoundError, ValidationError } from '../domain/errors.js';
import { IEventRepository } from '../domain/interfaces.js';
import { CreateEventInput, EventEntity, EventSearchCriteria, UpdateEventInput } from '../domain/types.js';

/**
 * Business logic and validation for event creation, search, updates, deletion, and seat management.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  listUpcomingEvents(now = new Date()): EventEntity[] {
    return this.eventRepository.findUpcoming(now.toISOString());
  }

  searchEvents(criteria: EventSearchCriteria, now = new Date()): EventEntity[] {
    const normalized: EventSearchCriteria = {
      name: criteria.name?.trim() || undefined,
      venue: criteria.venue?.trim() || undefined,
      category: criteria.category?.trim() || undefined,
      startDate: criteria.startDate ? this.normalizeBoundaryDate(criteria.startDate, 'start') : undefined,
      endDate: criteria.endDate ? this.normalizeBoundaryDate(criteria.endDate, 'end') : undefined,
      minPrice: criteria.minPrice,
      maxPrice: criteria.maxPrice,
    };

    if (normalized.minPrice !== undefined && (!Number.isFinite(normalized.minPrice) || normalized.minPrice < 0)) {
      throw new ValidationError('minPrice must be a non-negative number');
    }
    if (normalized.maxPrice !== undefined && (!Number.isFinite(normalized.maxPrice) || normalized.maxPrice < 0)) {
      throw new ValidationError('maxPrice must be a non-negative number');
    }
    if (
      normalized.minPrice !== undefined &&
      normalized.maxPrice !== undefined &&
      normalized.minPrice > normalized.maxPrice
    ) {
      throw new ValidationError('minPrice cannot exceed maxPrice');
    }
    if (normalized.startDate && normalized.endDate && normalized.startDate > normalized.endDate) {
      throw new ValidationError('startDate cannot be after endDate');
    }

    return this.eventRepository.search(normalized, now.toISOString());
  }

  createEvent(input: CreateEventInput): EventEntity {
    const eventCode = this.requireNonEmptyString(input.eventCode, 'Event code').toUpperCase();
    const name = this.requireNonEmptyString(input.name, 'Event name');
    const venue = this.requireNonEmptyString(input.venue, 'Venue');
    const category = this.requireNonEmptyString(input.category, 'Category').toLowerCase();
    const dateTime = this.parseIsoDateTime(input.dateTime, 'dateTime');
    const ticketPrice = this.parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    const seatsAvailable = this.parseWholeNumber(input.seatsAvailable, 'seatsAvailable', 0);

    const existingWithCode = this.eventRepository.findByCode(eventCode);
    if (existingWithCode) {
      throw new ConflictError(`Event code "${eventCode}" is already in use`);
    }

    return this.eventRepository.create({
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    });
  }

  updateEvent(id: string, input: UpdateEventInput): EventEntity {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updates: UpdateEventInput = {};

    if (input.eventCode !== undefined) {
      const normalizedCode = this.requireNonEmptyString(input.eventCode, 'Event code').toUpperCase();
      const collision = this.eventRepository.findByCode(normalizedCode);
      if (collision && collision.id !== id) {
        throw new ConflictError(`Event code "${normalizedCode}" is already in use by another event`);
      }
      updates.eventCode = normalizedCode;
    }

    if (input.name !== undefined) {
      updates.name = this.requireNonEmptyString(input.name, 'Event name');
    }
    if (input.venue !== undefined) {
      updates.venue = this.requireNonEmptyString(input.venue, 'Venue');
    }
    if (input.category !== undefined) {
      updates.category = this.requireNonEmptyString(input.category, 'Category').toLowerCase();
    }
    if (input.dateTime !== undefined) {
      updates.dateTime = this.parseIsoDateTime(input.dateTime, 'dateTime');
    }
    if (input.ticketPrice !== undefined) {
      updates.ticketPrice = this.parseNonNegativeNumber(input.ticketPrice, 'ticketPrice');
    }
    if (input.seatsAvailable !== undefined) {
      updates.seatsAvailable = this.parseWholeNumber(input.seatsAvailable, 'seatsAvailable', 0);
    }

    const updated = this.eventRepository.update(id, updates);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }

  addSeats(id: string, seats: number): EventEntity {
    const wholeSeats = this.parseWholeNumber(seats, 'seats', 1);
    const updated = this.eventRepository.addSeats(id, wholeSeats);
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  private requireNonEmptyString(value: unknown, fieldName: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${fieldName} is required`);
    }
    return value.trim();
  }

  private parseIsoDateTime(value: unknown, fieldName: string): string {
    if (typeof value !== 'string' || !value.trim()) {
      throw new ValidationError(`${fieldName} is required`);
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError(`${fieldName} must be a valid date and time`);
    }
    return parsed.toISOString();
  }

  private normalizeBoundaryDate(value: string, bound: 'start' | 'end'): string {
    const trimmed = value.trim();
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(trimmed);
    const candidate = isDateOnly
      ? `${trimmed}T${bound === 'start' ? '00:00:00.000Z' : '23:59:59.999Z'}`
      : trimmed;
    const parsed = new Date(candidate);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError(`Invalid ${bound}Date filter`);
    }
    return parsed.toISOString();
  }

  private parseNonNegativeNumber(value: unknown, fieldName: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new ValidationError(`${fieldName} must be a non-negative number`);
    }
    return Math.round(value * 100) / 100;
  }

  private parseWholeNumber(value: unknown, fieldName: string, min: number): number {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < min) {
      throw new ValidationError(`${fieldName} must be a whole number of at least ${min}`);
    }
    return value;
  }
}

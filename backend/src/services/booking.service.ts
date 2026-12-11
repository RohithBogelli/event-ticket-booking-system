import { NotFoundError, ValidationError } from '../domain/errors.js';
import { IBookingRepository, IEventRepository } from '../domain/interfaces.js';
import { BookingEntity, BookingWithEvent, EventEntity } from '../domain/types.js';

/**
 * Business rules for ticket booking, listing personal bookings, and cancellation.
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  bookTickets(
    userId: string,
    eventId: string,
    tickets: unknown,
    now = new Date()
  ): { booking: BookingEntity; event: EventEntity } {
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError('Number of tickets must be a whole number of at least 1');
    }

    const event = this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    return this.bookingRepository.createBookingAtomic({
      userId,
      eventId,
      tickets,
      nowIso: now.toISOString(),
    });
  }

  getMyBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepository.findByUserIdWithEvents(userId);
  }

  cancelBooking(
    userId: string,
    bookingId: string,
    now = new Date()
  ): { booking: BookingEntity; event: EventEntity } {
    return this.bookingRepository.cancelBookingAtomic({
      bookingId,
      userId,
      nowIso: now.toISOString(),
    });
  }
}

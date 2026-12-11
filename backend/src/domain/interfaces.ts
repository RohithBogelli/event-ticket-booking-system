import {
  BookingEntity,
  BookingWithEvent,
  CreateEventInput,
  EventEntity,
  EventSearchCriteria,
  UpdateEventInput,
  User,
  UserRole,
} from './types.js';

export interface IUserRepository {
  findByEmail(email: string): User | undefined;
  findById(id: string): User | undefined;
  create(input: { name: string; email: string; passwordHash: string; role: UserRole }): User;
}

export interface IEventRepository {
  findUpcoming(nowIso: string): EventEntity[];
  findById(id: string): EventEntity | undefined;
  findByCode(eventCode: string): EventEntity | undefined;
  search(criteria: EventSearchCriteria, nowIso: string): EventEntity[];
  create(input: CreateEventInput): EventEntity;
  update(id: string, input: UpdateEventInput): EventEntity | undefined;
  delete(id: string): boolean;
  addSeats(id: string, seats: number): EventEntity | undefined;
}

export interface IBookingRepository {
  findById(id: string): BookingEntity | undefined;
  findByUserIdWithEvents(userId: string): BookingWithEvent[];
  createBookingAtomic(params: {
    userId: string;
    eventId: string;
    tickets: number;
    nowIso: string;
  }): { booking: BookingEntity; event: EventEntity };
  cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    nowIso: string;
  }): { booking: BookingEntity; event: EventEntity };
}

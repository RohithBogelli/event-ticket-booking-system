import { AuthResponse, BookingItem, EventItem, EventSearchParams } from '../types';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error || 'Request failed', response.status);
  }
  return data as T;
}

export const apiClient = {
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getEvents: (token: string) => request<{ events: EventItem[] }>('/events', {}, token),

  searchEvents: (params: EventSearchParams, token: string) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value.trim() !== '') {
        query.set(key, value.trim());
      }
    });
    const qs = query.toString();
    return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`, {}, token);
  },

  createEvent: (
    payload: {
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    },
    token: string
  ) =>
    request<{ event: EventItem }>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    ),

  updateEvent: (
    id: string,
    payload: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }>,
    token: string
  ) =>
    request<{ event: EventItem }>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    ),

  deleteEvent: (id: string, token: string) =>
    request<{ message: string }>(`/events/${id}`, { method: 'DELETE' }, token),

  addSeats: (id: string, seats: number, token: string) =>
    request<{ event: EventItem }>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    ),

  bookTickets: (eventId: string, tickets: number, token: string) =>
    request<{ booking: BookingItem; event: EventItem }>(
      `/events/${eventId}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    ),

  getMyBookings: (token: string) =>
    request<{ bookings: BookingItem[] }>('/bookings/me', {}, token),

  cancelBooking: (bookingId: string, token: string) =>
    request<{ booking: BookingItem; event: EventItem }>(
      `/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token
    ),
};

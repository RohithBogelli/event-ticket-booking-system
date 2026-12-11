import { CalendarX2, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { BookTicketModal } from '../components/BookTicketModal';
import { EventCard } from '../components/EventCard';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { useAuth } from '../context/AuthContext';
import { EventItem, EventSearchParams } from '../types';

interface EventsDashboardPageProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsDashboardPage({ onNotify }: EventsDashboardPageProps) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadAllUpcoming = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiClient.getEvents(token);
      setEvents(res.events);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load events', 'error');
    } finally {
      setLoading(false);
    }
  }, [token, onNotify]);

  useEffect(() => {
    loadAllUpcoming();
  }, [loadAllUpcoming]);

  const handleSearch = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiClient.searchEvents(filters, token);
      setEvents(res.events);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Search failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    loadAllUpcoming();
  };

  const handleBookConfirm = async (eventId: string, tickets: number) => {
    if (!token) return;
    const res = await apiClient.bookTickets(eventId, tickets, token);
    setEvents((prev) => prev.map((evt) => (evt.id === eventId ? res.event : evt)));
    onNotify(
      `Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${res.event.name}! Total: $${res.booking.totalPrice.toFixed(2)}`,
      'success'
    );
  };

  const totalSeats = events.reduce((acc, e) => acc + e.seatsAvailable, 0);

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5" />
              Upcoming Lineup
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Explore &amp; Book Live Events
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Browse upcoming concerts, conferences, sports matches, and theatre productions.
            </p>
          </div>
          <div className="flex gap-4">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center">
              <p className="text-2xl font-extrabold">{events.length}</p>
              <p className="text-xs text-slate-300">Upcoming Events</p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-center">
              <p className="text-2xl font-extrabold text-amber-400">{totalSeats}</p>
              <p className="text-xs text-slate-300">Available Seats</p>
            </div>
          </div>
        </div>
      </section>

      <SearchFilterBar
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
        loading={loading}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <CalendarX2 className="h-12 w-12 text-slate-300" />
          <h3 className="mt-3 text-lg font-semibold text-slate-800">No upcoming events found</h3>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing or adjusting your search filters.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Show All Upcoming Events
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={setSelectedEvent} />
          ))}
        </div>
      )}

      {selectedEvent && (
        <BookTicketModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onConfirm={handleBookConfirm}
        />
      )}
    </div>
  );
}

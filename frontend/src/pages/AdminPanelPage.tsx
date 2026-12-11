import { Edit3, Plus, PlusCircle, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { AddSeatsModal } from '../components/AddSeatsModal';
import { EventFormModal } from '../components/EventFormModal';
import { useAuth } from '../context/AuthContext';
import { EventItem } from '../types';

interface AdminPanelPageProps {
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function AdminPanelPage({ onNotify }: AdminPanelPageProps) {
  const { token } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [addingSeatsEvent, setAddingSeatsEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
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
    loadEvents();
  }, [loadEvents]);

  const handleCreate = async (payload: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }) => {
    if (!token) return;
    const res = await apiClient.createEvent(payload, token);
    setEvents((prev) =>
      [...prev, res.event].sort((a, b) => a.dateTime.localeCompare(b.dateTime))
    );
    onNotify(`Created event "${res.event.name}"`, 'success');
  };

  const handleUpdate = async (payload: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }) => {
    if (!token || !editingEvent) return;
    const res = await apiClient.updateEvent(editingEvent.id, payload, token);
    setEvents((prev) => prev.map((e) => (e.id === editingEvent.id ? res.event : e)));
    onNotify(`Updated event "${res.event.name}"`, 'success');
  };

  const handleDelete = async (event: EventItem) => {
    if (!token) return;
    try {
      await apiClient.deleteEvent(event.id, token);
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
      onNotify(`Deleted event "${event.name}"`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete event', 'error');
    }
  };

  const handleAddSeats = async (eventId: string, seats: number) => {
    if (!token) return;
    const res = await apiClient.addSeats(eventId, seats, token);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? res.event : e)));
    onNotify(`Added ${seats} seats to "${res.event.name}"`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
            <ShieldCheck className="h-4 w-4" />
            Admin Controls
          </div>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">Event Management Studio</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create new events, update event details, add ticket inventory, or remove events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          <span>Create Event</span>
        </button>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">
            Loading events...
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center text-sm text-slate-500">
            No upcoming events yet. Click &ldquo;Create Event&rdquo; to add one.
          </div>
        ) : (
          events.map((event) => (
            <div
              key={event.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-indigo-200 sm:flex-row sm:items-center sm:p-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700">
                    {event.eventCode}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
                    {event.category}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      event.seatsAvailable === 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {event.seatsAvailable} seats
                  </span>
                </div>
                <h3 className="truncate text-base font-bold text-slate-900">{event.name}</h3>
                <p className="text-xs text-slate-500">
                  {event.venue} &bull; {new Date(event.dateTime).toLocaleString()} &bull;{' '}
                  <strong className="text-slate-800">${event.ticketPrice.toFixed(2)}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAddingSeatsEvent(event)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  title="Add seats"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  <span>Add Seats</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingEvent(event)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                  title="Edit event"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(event)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  title="Delete event"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {creating && (
        <EventFormModal onClose={() => setCreating(false)} onSubmit={handleCreate} />
      )}

      {editingEvent && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => setEditingEvent(null)}
          onSubmit={handleUpdate}
        />
      )}

      {addingSeatsEvent && (
        <AddSeatsModal
          event={addingSeatsEvent}
          onClose={() => setAddingSeatsEvent(null)}
          onConfirm={handleAddSeats}
        />
      )}
    </div>
  );
}

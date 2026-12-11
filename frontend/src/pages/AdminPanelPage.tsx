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

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Event &amp; Venue</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Date &amp; Time</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    Loading events...
                  </td>
                </tr>
              ) : events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    No upcoming events yet. Click &ldquo;Create Event&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-mono text-xs font-semibold text-indigo-700">
                      {event.eventCode}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{event.name}</p>
                      <p className="text-xs text-slate-500">{event.venue}</p>
                    </td>
                    <td className="px-5 py-4 capitalize text-slate-700">{event.category}</td>
                    <td className="px-5 py-4 text-xs text-slate-600">
                      {new Date(event.dateTime).toLocaleString()}
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-900">
                      ${event.ticketPrice.toFixed(2)}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          event.seatsAvailable === 0
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {event.seatsAvailable}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setAddingSeatsEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                          title="Add seats"
                        >
                          <PlusCircle className="h-3.5 w-3.5" />
                          <span>Seats</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingEvent(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          title="Edit event"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                          title="Delete event"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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

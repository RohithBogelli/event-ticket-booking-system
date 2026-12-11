import { Calendar, MapPin, Ticket, Users } from 'lucide-react';
import { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200',
  conference: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  theatre: 'bg-amber-100 text-amber-800 border-amber-200',
};

export function EventCard({ event, onBook }: EventCardProps) {
  const eventDate = new Date(event.dateTime);
  const hasStarted = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seatsAvailable <= 0;
  const bookDisabled = hasStarted || isSoldOut;

  const badgeClass =
    CATEGORY_STYLES[event.category.toLowerCase()] ?? 'bg-slate-100 text-slate-700 border-slate-200';

  const formattedDate = eventDate.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = eventDate.toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeClass}`}
          >
            {event.category}
          </span>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-bold leading-snug text-slate-900 group-hover:text-indigo-700">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" />
            <span>
              {formattedDate} at {formattedTime}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-slate-400" />
            {isSoldOut ? (
              <span className="font-semibold text-rose-600">Sold out (0 seats left)</span>
            ) : (
              <span>
                <strong className="text-slate-900">{event.seatsAvailable}</strong> seats available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Ticket-stub perforated divider */}
      <div className="relative border-t border-dashed border-slate-200 bg-slate-50/80 px-5 py-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Ticket Price
            </p>
            <p className="text-xl font-extrabold text-slate-900">${event.ticketPrice.toFixed(2)}</p>
          </div>

          <button
            type="button"
            disabled={bookDisabled}
            onClick={() => onBook(event)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              bookDisabled
                ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
            }`}
          >
            <Ticket className="h-4 w-4" />
            <span>{hasStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}

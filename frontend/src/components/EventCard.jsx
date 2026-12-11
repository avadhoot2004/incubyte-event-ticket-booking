import { Link } from 'react-router-dom';
import { formatISTDateTime, hasEventStarted } from '../utils/dateTime.js';

export default function EventCard({ event }) {
  const eventId = event.id ?? event._id;
  const started = hasEventStarted(event.dateTime);
  const soldOut = Number(event.seatsAvailable) <= 0;
  const formattedPrice = `₹${Number(event.ticketPrice ?? 0).toLocaleString('en-IN')}`;
  const formattedDate = formatISTDateTime(event.dateTime);

  return (
    <article className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {event.eventCode}
            </p>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">{event.name}</h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-700">
            {event.category}
          </span>
        </div>

        <dl className="mt-4 space-y-1.5 text-sm text-slate-600">
          <div>
            <dt className="sr-only">Venue</dt>
            <dd>{event.venue}</dd>
          </div>
          <div>
            <dt className="sr-only">Date and Time</dt>
            <dd>{formattedDate}</dd>
          </div>
          <div className="flex items-center justify-between pt-1">
            <dt className="sr-only">Ticket Price</dt>
            <dd className="font-semibold text-slate-900">{formattedPrice}</dd>
            <dd>
              {started ? (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                  Event Started
                </span>
              ) : soldOut ? (
                <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                  Sold Out
                </span>
              ) : (
                <span className="text-xs font-medium text-emerald-700">
                  {event.seatsAvailable} {event.seatsAvailable === 1 ? 'seat' : 'seats'} available
                </span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <Link
          to={`/events/${eventId}`}
          state={{ event }}
          className="inline-flex w-full items-center justify-center rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          View Details
        </Link>
      </div>
    </article>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getEvents } from '../api/eventApi.js';
import { formatISTDateTime, hasEventStarted } from '../utils/dateTime.js';

export default function EventDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const stateEvent = location.state?.event;
  const matchedStateEvent =
    stateEvent && stateEvent.id === id ? stateEvent : null;

  const [event, setEvent] = useState(
    matchedStateEvent && !matchedStateEvent.isDeleted ? matchedStateEvent : null
  );
  const [isLoading, setIsLoading] = useState(!matchedStateEvent);
  const [error, setError] = useState('');

  useEffect(() => {
    if (matchedStateEvent) {
      setEvent(matchedStateEvent.isDeleted ? null : matchedStateEvent);
      setIsLoading(false);
      setError('');
      return;
    }

    let isMounted = true;

    async function loadEvent() {
      setIsLoading(true);
      setError('');
      setEvent(null);

      try {
        const data = await getEvents();
        if (!isMounted) return;

        const list = Array.isArray(data) ? data : data?.events ?? [];
        const found = list.find((item) => item.id === id);

        setEvent(found && !found.isDeleted ? found : null);
      } catch (err) {
        if (!isMounted) return;
        setError(err?.message || 'Unable to load event details');
        setEvent(null);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      isMounted = false;
    };
  }, [id, matchedStateEvent]);

  const backLink = (
    <Link
      to="/"
      className="inline-flex items-center text-sm font-medium text-slate-700 hover:text-slate-900"
    >
      &larr; Back to Events
    </Link>
  );

  if (isLoading) {
    return (
      <div className="space-y-4">
        {backLink}
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          Loading event details...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        {backLink}
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="space-y-4">
        {backLink}
        <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          Event not found.
        </div>
      </div>
    );
  }

  const started = hasEventStarted(event.dateTime);
  const soldOut = Number(event.seatsAvailable) <= 0;
  const priceDisplay =
    Number(event.ticketPrice) === 0
      ? 'Free'
      : `₹${Number(event.ticketPrice).toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      <div>{backLink}</div>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {event.eventCode}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              {event.name}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium capitalize text-slate-700">
              {event.category}
            </span>
            {started ? (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                Event Started
              </span>
            ) : soldOut ? (
              <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                Sold Out
              </span>
            ) : null}
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-medium text-slate-500">Venue</dt>
            <dd className="mt-1 text-slate-900">{event.venue}</dd>
          </div>

          <div>
            <dt className="font-medium text-slate-500">Date &amp; Time</dt>
            <dd className="mt-1 text-slate-900">{formatISTDateTime(event.dateTime)}</dd>
          </div>

          <div>
            <dt className="font-medium text-slate-500">Ticket Price</dt>
            <dd className="mt-1 font-semibold text-slate-900">{priceDisplay}</dd>
          </div>

          <div>
            <dt className="font-medium text-slate-500">Available Seats</dt>
            <dd className="mt-1 text-slate-900">{event.seatsAvailable}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

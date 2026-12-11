import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { getEvents } from '../api/eventApi.js';
import { bookTickets } from '../api/bookingApi.js';
import { formatISTDateTime, hasEventStarted } from '../utils/dateTime.js';
import { clearStaleEvent, isEventStale } from '../utils/staleEvents.js';

export default function EventDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const stateEvent = location.state?.event;
  const matchedStateEvent =
    stateEvent && stateEvent.id === id ? stateEvent : null;

  const [event, setEvent] = useState(
    matchedStateEvent && !matchedStateEvent.isDeleted ? matchedStateEvent : null
  );
  const [isLoading, setIsLoading] = useState(!matchedStateEvent);
  const [error, setError] = useState('');
  const [ticketsInput, setTicketsInput] = useState('1');
  const [isBooking, setIsBooking] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingConfirmation, setBookingConfirmation] = useState(null);
  const bookingRequestIdRef = useRef(0);
  const prevIdRef = useRef(id);

  useEffect(() => {
    if (prevIdRef.current !== id) {
      prevIdRef.current = id;
      bookingRequestIdRef.current += 1;
      setTicketsInput('1');
      setIsBooking(false);
      setBookingError('');
      setBookingConfirmation(null);
    }

    const shouldRefreshStaleState = Boolean(matchedStateEvent) && isEventStale(id);

    if (matchedStateEvent && !shouldRefreshStaleState) {
      setEvent(matchedStateEvent.isDeleted ? null : matchedStateEvent);
      setIsLoading(false);
      setError('');
      return () => {
        bookingRequestIdRef.current += 1;
      };
    }

    bookingRequestIdRef.current += 1;
    let isMounted = true;

    async function loadEvent() {
      if (!matchedStateEvent) {
        setIsLoading(true);
        setEvent(null);
      }
      setError('');

      try {
        const data = await getEvents();
        if (!isMounted) return;

        const list = Array.isArray(data) ? data : data?.events ?? [];
        const found = list.find((item) => item.id === id);
        const validEvent = found && !found.isDeleted ? found : null;

        setEvent(validEvent);
        if (shouldRefreshStaleState) {
          clearStaleEvent(id);
          if (validEvent) {
            navigate(location.pathname, {
              replace: true,
              state: { ...location.state, event: validEvent },
            });
          }
        }
      } catch (err) {
        if (!isMounted) return;
        if (!matchedStateEvent) {
          setError(err?.message || 'Unable to load event details');
          setEvent(null);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadEvent();

    return () => {
      isMounted = false;
      bookingRequestIdRef.current += 1;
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
  const canBook = !started && !soldOut;
  const priceDisplay =
    Number(event.ticketPrice) === 0
      ? 'Free'
      : `₹${Number(event.ticketPrice).toLocaleString('en-IN')}`;

  const parsedQty = Number(ticketsInput);
  const previewQty = Number.isInteger(parsedQty) && parsedQty >= 1 ? parsedQty : 0;
  const totalDisplay =
    Number(event.ticketPrice) === 0
      ? 'Free'
      : `₹${(previewQty * Number(event.ticketPrice ?? 0)).toLocaleString('en-IN')}`;

  async function handleBookSubmit(e) {
    e.preventDefault();
    if (isBooking || !canBook) {
      return;
    }

    const trimmed = String(ticketsInput).trim();
    const qty = Number(trimmed);

    if (!trimmed || !Number.isInteger(qty) || qty < 1) {
      setBookingError('Please enter a valid whole number of tickets (at least 1).');
      return;
    }

    if (qty > Number(event.seatsAvailable)) {
      setBookingError(`Only ${event.seatsAvailable} seats available.`);
      return;
    }

    const requestId = ++bookingRequestIdRef.current;
    setBookingError('');
    setIsBooking(true);

    try {
      const result = await bookTickets(event.id, qty);
      if (bookingRequestIdRef.current !== requestId) {
        return;
      }

      const booking = result?.booking ?? result;
      const updatedEvent = {
        ...event,
        seatsAvailable: Math.max(0, Number(event.seatsAvailable) - qty),
      };
      setBookingConfirmation(booking);
      setEvent(updatedEvent);
      setTicketsInput('1');
      clearStaleEvent(event.id);
      if (location.state?.event?.id === event.id) {
        navigate(location.pathname, {
          replace: true,
          state: { ...location.state, event: updatedEvent },
        });
      }
    } catch (err) {
      if (bookingRequestIdRef.current !== requestId) {
        return;
      }
      setBookingError(err?.message || 'Unable to complete booking');
    } finally {
      if (bookingRequestIdRef.current === requestId) {
        setIsBooking(false);
      }
    }
  }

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

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Book Tickets</h2>

        {!canBook ? (
          <p className="mt-2 text-sm text-slate-600">
            {started
              ? 'Booking is closed because this event has already started.'
              : 'Tickets are no longer available for this event.'}
          </p>
        ) : (
          <form onSubmit={handleBookSubmit} noValidate className="mt-4 space-y-4">
            {bookingError ? (
              <div
                role="alert"
                className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {bookingError}
              </div>
            ) : null}

            <div className="flex flex-wrap items-end gap-4">
              <div className="w-40">
                <label
                  htmlFor="booking-tickets"
                  className="block text-sm font-medium text-slate-700"
                >
                  Number of Tickets
                </label>
                <input
                  id="booking-tickets"
                  name="tickets"
                  type="number"
                  min="1"
                  max={event.seatsAvailable}
                  step="1"
                  value={ticketsInput}
                  onChange={(e) => setTicketsInput(e.target.value)}
                  disabled={isBooking}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none disabled:bg-slate-100"
                />
              </div>

              <div className="pb-2 text-sm text-slate-700">
                <p className="font-medium">Total: {totalDisplay}</p>
              </div>

              <button
                type="submit"
                disabled={isBooking}
                className="rounded-md bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isBooking ? 'Booking...' : 'Book Tickets'}
              </button>
            </div>
          </form>
        )}

        {bookingConfirmation ? (
          <div className="mt-6 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
            <h3 className="font-semibold">Booking Summary</h3>
            <dl className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase text-emerald-700">Booking ID</dt>
                <dd className="font-medium">{bookingConfirmation.id}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase text-emerald-700">Status</dt>
                <dd className="font-medium capitalize">{bookingConfirmation.status}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase text-emerald-700">Tickets</dt>
                <dd className="font-medium">{bookingConfirmation.tickets}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase text-emerald-700">Total Paid</dt>
                <dd className="font-medium">
                  {Number(bookingConfirmation.totalPrice) === 0
                    ? 'Free'
                    : `₹${Number(bookingConfirmation.totalPrice).toLocaleString('en-IN')}`}
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </section>
    </div>
  );
}

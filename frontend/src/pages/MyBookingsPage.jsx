import { useEffect, useState } from 'react';
import { cancelBooking, getMyBookings } from '../api/bookingApi.js';
import { formatISTDateTime, hasEventStarted } from '../utils/dateTime.js';
import { markEventStale } from '../utils/staleEvents.js';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelError, setCancelError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadBookings() {
      setIsLoading(true);
      setError('');
      try {
        const data = await getMyBookings();
        if (!isMounted) return;
        const list = Array.isArray(data) ? data : data?.bookings ?? [];
        setBookings(list);
      } catch (err) {
        if (!isMounted) return;
        setError(err?.message || 'Failed to load bookings');
        setBookings([]);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadBookings();

    return () => {
      isMounted = false;
    };
  }, []);

  async function handleCancel(bookingId) {
    if (cancellingId === bookingId) {
      return;
    }

    setCancelError('');
    setCancellingId(bookingId);

    try {
      const result = await cancelBooking(bookingId);
      const updated = result?.booking ?? result;
      const targetBooking = bookings.find((item) => item.id === bookingId);
      const affectedEventId =
        updated?.eventId ?? targetBooking?.eventId ?? targetBooking?.event?.id;
      markEventStale(affectedEventId);

      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId
            ? {
                ...item,
                ...updated,
                event: updated?.event ?? item.event,
              }
            : item
        )
      );
    } catch (err) {
      setCancelError(err?.message || 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          View your ticket reservations and cancel eligible upcoming bookings.
        </p>
      </section>

      {cancelError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {cancelError}
        </div>
      ) : null}

      {isLoading ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          Loading bookings...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      ) : bookings.length === 0 ? (
        <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
          No bookings found.
        </p>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const event = booking.event;
            const hasKnownFutureEvent =
              Boolean(event?.dateTime) && !hasEventStarted(event.dateTime);
            const canCancel = booking.status === 'confirmed' && hasKnownFutureEvent;
            const totalDisplay =
              Number(booking.totalPrice) === 0
                ? 'Free'
                : `₹${Number(booking.totalPrice).toLocaleString('en-IN')}`;
            const isCancelling = cancellingId === booking.id;

            return (
              <article
                key={booking.id}
                className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {event?.eventCode || 'EVENT'} &bull; Booking #{booking.id}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-900">
                      {event?.name || 'Event Unavailable'}
                    </h2>
                    {event?.venue ? (
                      <p className="mt-0.5 text-sm text-slate-600">{event.venue}</p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    {event?.isDeleted ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        Event Removed
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        booking.status === 'cancelled'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-slate-500">Event Date &amp; Time</dt>
                    <dd className="mt-0.5 text-slate-900">
                      {event?.dateTime ? formatISTDateTime(event.dateTime) : 'N/A'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Tickets</dt>
                    <dd className="mt-0.5 text-slate-900">{booking.tickets}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Total Price</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">{totalDisplay}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Booked At</dt>
                    <dd className="mt-0.5 text-slate-900">{formatISTDateTime(booking.bookedAt)}</dd>
                  </div>
                </dl>

                {canCancel ? (
                  <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => handleCancel(booking.id)}
                      disabled={isCancelling}
                      className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isCancelling ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

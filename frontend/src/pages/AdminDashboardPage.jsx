import { useCallback, useEffect, useState } from 'react';
import { addSeats, createEvent, deleteEvent, getEvents, updateEvent } from '../api/eventApi.js';
import { formatISTDateTime } from '../utils/dateTime.js';

const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

const INITIAL_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '0',
  seatsAvailable: '1',
};

function toISTDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  return new Date(istMs).toISOString().slice(0, 16);
}

function toISTIsoPayload(dateTimeLocal) {
  const trimmed = String(dateTimeLocal || '').trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) {
    return `${trimmed}:00.000+05:30`;
  }
  return trimmed;
}

export default function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [seatInputs, setSeatInputs] = useState({});
  const [addingSeatsId, setAddingSeatsId] = useState(null);
  const [seatError, setSeatError] = useState('');

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    setSeatError('');
    try {
      const data = await getEvents();
      const list = Array.isArray(data) ? data : data?.events ?? [];
      setEvents(list);
    } catch (err) {
      setError(err?.message || 'Failed to load events');
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function startEdit(event) {
    setFormError('');
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode || '',
      name: event.name || '',
      venue: event.venue || '',
      category: event.category || 'concert',
      dateTime: toISTDateTimeLocalValue(event.dateTime),
      ticketPrice: String(event.ticketPrice ?? 0),
      seatsAvailable: String(event.seatsAvailable ?? 1),
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setFormError('');
    setForm(INITIAL_FORM);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (isSubmitting) return;

    const eventCode = form.eventCode.trim().toUpperCase();
    const name = form.name.trim();
    const venue = form.venue.trim();
    const category = form.category;
    const dateTime = toISTIsoPayload(form.dateTime);
    const ticketPrice = Number(form.ticketPrice);
    const seatsAvailable = Number(form.seatsAvailable);

    if (!eventCode || !name || !venue || !category || !dateTime) {
      setFormError('Please fill in all required event fields.');
      return;
    }

    if (Number.isNaN(ticketPrice) || ticketPrice < 0) {
      setFormError('Ticket price must be 0 or greater.');
      return;
    }

    if (!editingId && (!Number.isInteger(seatsAvailable) || seatsAvailable < 1)) {
      setFormError('Seats available must be a whole number of at least 1.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);

    try {
      if (editingId) {
        const updates = {
          eventCode,
          name,
          venue,
          category,
          dateTime,
          ticketPrice,
        };
        const result = await updateEvent(editingId, updates);
        const updatedEvent = result?.event ?? result;
        setEvents((prev) =>
          prev.map((item) => (item.id === editingId ? updatedEvent : item))
        );
        cancelEdit();
      } else {
        const payload = {
          eventCode,
          name,
          venue,
          category,
          dateTime,
          ticketPrice,
          seatsAvailable,
        };
        const result = await createEvent(payload);
        const createdEvent = result?.event ?? result;
        setEvents((prev) => [...prev, createdEvent]);
        setForm(INITIAL_FORM);
      }
    } catch (err) {
      setFormError(err?.message || 'Failed to save event');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(eventId) {
    if (deletingId === eventId) return;

    setError('');
    setDeletingId(eventId);
    try {
      await deleteEvent(eventId);
      setEvents((prev) => prev.filter((item) => item.id !== eventId));
      if (editingId === eventId) {
        cancelEdit();
      }
    } catch (err) {
      setError(err?.message || 'Failed to delete event');
    } finally {
      setDeletingId(null);
    }
  }

  function handleSeatInputChange(eventId, value) {
    setSeatError('');
    setSeatInputs((prev) => ({ ...prev, [eventId]: value }));
  }

  async function handleAddSeats(e, eventId) {
    e.preventDefault();
    if (addingSeatsId === eventId) return;

    const rawValue = String(seatInputs[eventId] ?? '').trim();
    const seats = Number(rawValue);
    if (!rawValue || !Number.isInteger(seats) || seats < 1) {
      setSeatError('Seats to add must be a positive whole number.');
      return;
    }

    setSeatError('');
    setAddingSeatsId(eventId);
    try {
      const result = await addSeats(eventId, seats);
      const updatedEvent = result?.event ?? result;
      setEvents((prev) =>
        prev.map((item) => (item.id === eventId ? updatedEvent : item))
      );
      setSeatInputs((prev) => ({ ...prev, [eventId]: '' }));
    } catch (err) {
      setSeatError(err?.message || 'Failed to add seats');
    } finally {
      setAddingSeatsId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create, update, and manage upcoming events.
        </p>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          {editingId ? 'Edit Event' : 'Create Event'}
        </h2>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="admin-event-code" className="block text-xs font-medium text-slate-700">
                Event Code
              </label>
              <input
                id="admin-event-code"
                name="eventCode"
                type="text"
                value={form.eventCode}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-event-name" className="block text-xs font-medium text-slate-700">
                Event Name
              </label>
              <input
                id="admin-event-name"
                name="name"
                type="text"
                value={form.name}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-venue" className="block text-xs font-medium text-slate-700">
                Venue
              </label>
              <input
                id="admin-venue"
                name="venue"
                type="text"
                value={form.venue}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-category" className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                id="admin-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm capitalize focus:border-slate-500 focus:outline-none"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-datetime" className="block text-xs font-medium text-slate-700">
                Date &amp; Time (IST)
              </label>
              <input
                id="admin-datetime"
                name="dateTime"
                type="datetime-local"
                value={form.dateTime}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="admin-ticket-price" className="block text-xs font-medium text-slate-700">
                Ticket Price (₹)
              </label>
              <input
                id="admin-ticket-price"
                name="ticketPrice"
                type="number"
                min="0"
                value={form.ticketPrice}
                onChange={handleChange}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
              />
            </div>

            {!editingId ? (
              <div>
                <label
                  htmlFor="admin-seats-available"
                  className="block text-xs font-medium text-slate-700"
                >
                  Seats Available
                </label>
                <input
                  id="admin-seats-available"
                  name="seatsAvailable"
                  type="number"
                  min="1"
                  step="1"
                  value={form.seatsAvailable}
                  onChange={handleChange}
                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
              </div>
            ) : null}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting
                ? editingId
                  ? 'Updating...'
                  : 'Creating...'
                : editingId
                  ? 'Update Event'
                  : 'Create Event'}
            </button>
            {editingId ? (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={isSubmitting}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel Edit
              </button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Manage Events</h2>

        {seatError ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {seatError}
          </div>
        ) : null}

        {isLoading ? (
          <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            Loading events...
          </p>
        ) : error ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        ) : events.length === 0 ? (
          <p className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            No events found.
          </p>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <article
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {event.eventCode} &bull; {event.category}
                  </p>
                  <h3 className="text-base font-semibold text-slate-900">{event.name}</h3>
                  <p className="text-sm text-slate-600">
                    {event.venue} &bull; {formatISTDateTime(event.dateTime)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Price: {Number(event.ticketPrice) === 0 ? 'Free' : `₹${event.ticketPrice}`} &bull;
                    Seats: {event.seatsAvailable}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <form
                    onSubmit={(e) => handleAddSeats(e, event.id)}
                    noValidate
                    className="flex items-center gap-2"
                  >
                    <label htmlFor={`add-seats-${event.id}`} className="sr-only">
                      Seats to add for {event.name}
                    </label>
                    <input
                      id={`add-seats-${event.id}`}
                      type="number"
                      min="1"
                      step="1"
                      placeholder="Seats"
                      value={seatInputs[event.id] ?? ''}
                      onChange={(e) => handleSeatInputChange(event.id, e.target.value)}
                      disabled={addingSeatsId === event.id}
                      className="w-20 rounded-md border border-slate-300 px-2.5 py-1.5 text-sm focus:border-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                    />
                    <button
                      type="submit"
                      disabled={addingSeatsId === event.id}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {addingSeatsId === event.id ? 'Adding...' : 'Add Seats'}
                    </button>
                  </form>
                  <button
                    type="button"
                    onClick={() => startEdit(event)}
                    className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(event.id)}
                    disabled={deletingId === event.id}
                    className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === event.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

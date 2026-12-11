import { useCallback, useEffect, useState } from 'react';
import { getEvents, searchEvents } from '../api/eventApi.js';
import EventCard from '../components/EventCard.jsx';
import EventSearchBar from '../components/EventSearchBar.jsx';

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await getEvents();
      setEvents(Array.isArray(data) ? data : data?.events ?? []);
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

  async function handleSearch(filters) {
    setIsLoading(true);
    setError('');
    try {
      const normalizedFilters = { ...filters };
      if (/^\d{4}-\d{2}-\d{2}$/.test(normalizedFilters.startDate || '')) {
        normalizedFilters.startDate = `${normalizedFilters.startDate}T00:00:00.000+05:30`;
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(normalizedFilters.endDate || '')) {
        normalizedFilters.endDate = `${normalizedFilters.endDate}T23:59:59.999+05:30`;
      }
      const data = await searchEvents(normalizedFilters);
      setEvents(Array.isArray(data) ? data : data?.events ?? []);
    } catch (err) {
      setError(err?.message || 'Failed to search events');
      setEvents([]);
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    loadEvents();
  }

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          TDD Kata: Event Ticket Booking System
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse upcoming events, filter by category, venue, date or price, and book your seats.
        </p>
      </section>

      <EventSearchBar onSearch={handleSearch} onReset={handleReset} isLoading={isLoading} />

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
          No events found matching your criteria.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id ?? event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}

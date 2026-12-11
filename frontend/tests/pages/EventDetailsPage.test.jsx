import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom';
import EventDetailsPage from '../../src/pages/EventDetailsPage.jsx';
import * as eventApi from '../../src/api/eventApi.js';

vi.mock('../../src/api/eventApi.js', () => ({
  getEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

const sampleEvent = {
  id: 'evt-1',
  eventCode: 'EVT-001',
  name: 'Sunburn Arena',
  venue: 'Vagator, Goa',
  category: 'concert',
  dateTime: '2026-12-20T13:30:00.000Z',
  ticketPrice: 1500,
  seatsAvailable: 40,
  isDeleted: false,
};

const freeEvent = {
  id: 'evt-2',
  eventCode: 'EVT-002',
  name: 'React India',
  venue: 'Bengaluru',
  category: 'conference',
  dateTime: '2026-12-22T04:30:00.000Z',
  ticketPrice: 0,
  seatsAvailable: 120,
  isDeleted: false,
};

function renderEventDetails(initialEntry) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/events/:id" element={<EventDetailsPage />} />
        <Route path="/" element={<div>Events Home</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EventDetailsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses matching location.state.event without calling getEvents and renders metadata and back link', () => {
    renderEventDetails({
      pathname: '/events/evt-1',
      state: { event: sampleEvent },
    });

    expect(eventApi.getEvents).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Sunburn Arena' })).toBeInTheDocument();
    expect(screen.getByText(/EVT-001/)).toBeInTheDocument();
    expect(screen.getByText(/Vagator, Goa/)).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText(/20 Dec 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/IST/)).toBeInTheDocument();
    expect(screen.getByText(/1,?500/)).toBeInTheDocument();
    expect(screen.getByText(/40/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/');
  });

  it('displays Free when ticketPrice is 0', () => {
    renderEventDetails({
      pathname: '/events/evt-2',
      state: { event: freeEvent },
    });

    expect(screen.getByRole('heading', { name: 'React India' })).toBeInTheDocument();
    expect(screen.getByText(/^free$/i)).toBeInTheDocument();
  });

  it('shows loading state and falls back to getEvents when navigation state is missing', async () => {
    eventApi.getEvents.mockResolvedValueOnce({
      events: [sampleEvent, freeEvent],
    });

    renderEventDetails('/events/evt-2');

    expect(screen.getByText(/loading event/i)).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'React India' })).toBeInTheDocument();
    expect(eventApi.getEvents).toHaveBeenCalledTimes(1);
  });

  it('falls back to getEvents when location.state.event id does not match route id', async () => {
    eventApi.getEvents.mockResolvedValueOnce({
      events: [sampleEvent, freeEvent],
    });

    renderEventDetails({
      pathname: '/events/evt-2',
      state: { event: sampleEvent },
    });

    expect(await screen.findByRole('heading', { name: 'React India' })).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Sunburn Arena' })
    ).not.toBeInTheDocument();
    expect(eventApi.getEvents).toHaveBeenCalledTimes(1);
  });

  it('displays not-found message when event is missing from getEvents', async () => {
    eventApi.getEvents.mockResolvedValueOnce({
      events: [sampleEvent],
    });

    renderEventDetails('/events/non-existent');

    expect(await screen.findByText(/event not found/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/');
  });

  it('displays not-found message when event is soft-deleted (isDeleted: true)', async () => {
    eventApi.getEvents.mockResolvedValueOnce({
      events: [{ ...sampleEvent, isDeleted: true }],
    });

    renderEventDetails('/events/evt-1');

    expect(await screen.findByText(/event not found/i)).toBeInTheDocument();
  });

  it('displays API error alert when getEvents rejects', async () => {
    eventApi.getEvents.mockRejectedValueOnce(new Error('Unable to load event details'));

    renderEventDetails('/events/evt-1');

    expect(await screen.findByRole('alert')).toHaveTextContent(/unable to load event details/i);
    expect(screen.getByRole('link', { name: /back to events/i })).toHaveAttribute('href', '/');
  });

  it('clears previous event and fetches new event when navigating between event IDs while mounted', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({
      events: [sampleEvent, freeEvent],
    });

    render(
      <MemoryRouter initialEntries={[{ pathname: '/events/evt-1', state: { event: sampleEvent } }]}>
        <Routes>
          <Route
            path="/events/:id"
            element={
              <>
                <EventDetailsPage />
                <Link to="/events/evt-2">Next Event</Link>
              </>
            }
          />
          <Route path="/" element={<div>Events Home</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Sunburn Arena' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /next event/i }));

    expect(await screen.findByRole('heading', { name: 'React India' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Sunburn Arena' })).not.toBeInTheDocument();
    expect(eventApi.getEvents).toHaveBeenCalledTimes(1);
  });
});

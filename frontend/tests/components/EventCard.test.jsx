import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import EventCard from '../../src/components/EventCard.jsx';

function EventDetailsProbe() {
  const location = useLocation();
  return (
    <div>
      <div>Event Details Route</div>
      <div data-testid="nav-state-name">{location.state?.event?.name || 'none'}</div>
    </div>
  );
}

function renderEventCard(event) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<EventCard event={event} />} />
        <Route path="/events/:id" element={<EventDetailsProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('EventCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-10T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const upcomingEvent = {
    id: 'evt-1',
    eventCode: 'EVT-001',
    name: 'Sunburn Arena',
    venue: 'Vagator, Goa',
    category: 'concert',
    dateTime: '2026-12-20T13:30:00.000Z',
    ticketPrice: 1500,
    seatsAvailable: 25,
  };

  it('renders event information, IST date/time, price, and availability', () => {
    renderEventCard(upcomingEvent);

    expect(screen.getByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText(/EVT-001/)).toBeInTheDocument();
    expect(screen.getByText(/Vagator, Goa/)).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText(/20 Dec 2026/i)).toBeInTheDocument();
    expect(screen.getByText(/IST/)).toBeInTheDocument();
    expect(screen.getByText(/1,?500/)).toBeInTheDocument();
    expect(screen.getByText(/25\s+seats?\s+available/i)).toBeInTheDocument();
  });

  it('shows Sold Out indicator when seatsAvailable is 0', () => {
    renderEventCard({ ...upcomingEvent, seatsAvailable: 0 });

    expect(screen.getByText(/sold out/i)).toBeInTheDocument();
  });

  it('shows Event Started indicator when event has already started', () => {
    renderEventCard({
      ...upcomingEvent,
      dateTime: '2026-12-10T09:00:00.000Z',
    });

    expect(screen.getByText(/event started/i)).toBeInTheDocument();
  });

  it('navigates to /events/:id with event in router state when clicked', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderEventCard(upcomingEvent);

    const detailsLink = screen.getByRole('link', { name: /view details|book|details/i });
    expect(detailsLink).toHaveAttribute('href', '/events/evt-1');

    await user.click(detailsLink);

    expect(screen.getByText('Event Details Route')).toBeInTheDocument();
    expect(screen.getByTestId('nav-state-name')).toHaveTextContent('Sunburn Arena');
  });
});

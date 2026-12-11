import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom';
import EventDetailsPage from '../../src/pages/EventDetailsPage.jsx';
import * as eventApi from '../../src/api/eventApi.js';
import * as bookingApi from '../../src/api/bookingApi.js';

vi.mock('../../src/api/eventApi.js', () => ({
  getEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

vi.mock('../../src/api/bookingApi.js', () => ({
  bookTickets: vi.fn(),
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
    expect(screen.getByText(/^₹1,500$/)).toBeInTheDocument();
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

  describe('Ticket Booking', () => {
    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'));
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('renders booking form with default quantity 1 and live total price calculation', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderEventDetails({
        pathname: '/events/evt-1',
        state: { event: sampleEvent },
      });

      const ticketsInput = screen.getByLabelText(/tickets|quantity/i);
      expect(ticketsInput).toHaveValue(1);
      expect(screen.getByText(/total.*1,?500/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /book tickets/i })).toBeEnabled();

      await user.clear(ticketsInput);
      await user.type(ticketsInput, '3');

      expect(screen.getByText(/total.*4,?500/i)).toBeInTheDocument();
    });

    it('supports booking a free event (ticketPrice === 0)', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      bookingApi.bookTickets.mockResolvedValueOnce({
        booking: {
          id: 'bkg-free-1',
          tickets: 2,
          unitPriceAtBooking: 0,
          totalPrice: 0,
          status: 'confirmed',
        },
      });

      renderEventDetails({
        pathname: '/events/evt-2',
        state: { event: freeEvent },
      });

      const ticketsInput = screen.getByLabelText(/tickets|quantity/i);
      await user.clear(ticketsInput);
      await user.type(ticketsInput, '2');
      await user.click(screen.getByRole('button', { name: /book tickets/i }));

      await waitFor(() => {
        expect(bookingApi.bookTickets).toHaveBeenCalledWith('evt-2', 2);
      });
      expect(await screen.findByText(/bkg-free-1/)).toBeInTheDocument();
      expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
    });

    it('validates zero, negative, fractional, and exceeding-seats quantities without calling bookTickets', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      renderEventDetails({
        pathname: '/events/evt-1',
        state: { event: { ...sampleEvent, seatsAvailable: 5 } },
      });

      const ticketsInput = screen.getByLabelText(/tickets|quantity/i);
      const bookButton = screen.getByRole('button', { name: /book tickets/i });

      for (const invalidQty of ['0', '-2', '1.5', '6']) {
        await user.clear(ticketsInput);
        await user.type(ticketsInput, invalidQty);
        await user.click(bookButton);

        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(bookingApi.bookTickets).not.toHaveBeenCalled();
      }
    });

    it('submits booking, shows loading state, prevents duplicate submissions, displays confirmation, and updates available seats', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      let resolveBooking;
      bookingApi.bookTickets.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveBooking = resolve;
          })
      );

      renderEventDetails({
        pathname: '/events/evt-1',
        state: { event: sampleEvent },
      });

      const ticketsInput = screen.getByLabelText(/tickets|quantity/i);
      await user.clear(ticketsInput);
      await user.type(ticketsInput, '2');

      const bookButton = screen.getByRole('button', { name: /book tickets/i });
      await user.click(bookButton);

      expect(bookButton).toBeDisabled();
      expect(screen.getByRole('button', { name: /booking/i })).toBeDisabled();

      await user.click(bookButton);
      expect(bookingApi.bookTickets).toHaveBeenCalledTimes(1);
      expect(bookingApi.bookTickets).toHaveBeenCalledWith('evt-1', 2);

      resolveBooking({
        booking: {
          id: 'bkg-101',
          tickets: 2,
          unitPriceAtBooking: 1500,
          totalPrice: 3000,
          status: 'confirmed',
        },
      });

      expect(await screen.findByText(/bkg-101/)).toBeInTheDocument();
      expect(screen.getByText(/confirmed/i)).toBeInTheDocument();
      expect(screen.getByText(/3,?000/)).toBeInTheDocument();
      expect(screen.getByText('38')).toBeInTheDocument();
    });

    it('displays API error alert when bookTickets fails', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      bookingApi.bookTickets.mockRejectedValueOnce(new Error('Not enough seats available'));

      renderEventDetails({
        pathname: '/events/evt-1',
        state: { event: sampleEvent },
      });

      await user.click(screen.getByRole('button', { name: /book tickets/i }));

      expect(await screen.findByRole('alert')).toHaveTextContent(/not enough seats available/i);
    });

    it('disables or blocks booking when event is sold out', () => {
      renderEventDetails({
        pathname: '/events/evt-1',
        state: { event: { ...sampleEvent, seatsAvailable: 0 } },
      });

      expect(screen.getByText(/sold out/i)).toBeInTheDocument();
      const bookButton = screen.queryByRole('button', { name: /book tickets/i });
      if (bookButton) {
        expect(bookButton).toBeDisabled();
      }
      expect(bookingApi.bookTickets).not.toHaveBeenCalled();
    });

    it('disables or blocks booking when event has already started', () => {
      renderEventDetails({
        pathname: '/events/evt-1',
        state: { event: { ...sampleEvent, dateTime: '2026-12-10T10:00:00.000Z' } },
      });

      expect(screen.getByText(/event started/i)).toBeInTheDocument();
      const bookButton = screen.queryByRole('button', { name: /book tickets/i });
      if (bookButton) {
        expect(bookButton).toBeDisabled();
      }
      expect(bookingApi.bookTickets).not.toHaveBeenCalled();
    });

    it('ignores a stale booking resolution after navigating to another event', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      let resolveStaleBooking;
      bookingApi.bookTickets.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveStaleBooking = resolve;
          })
      );

      render(
        <MemoryRouter initialEntries={[{ pathname: '/events/evt-1', state: { event: sampleEvent } }]}>
          <Routes>
            <Route
              path="/events/:id"
              element={
                <>
                  <EventDetailsPage />
                  <Link to="/events/evt-2" state={{ event: freeEvent }}>
                    Switch to Event B
                  </Link>
                </>
              }
            />
            <Route path="/" element={<div>Events Home</div>} />
          </Routes>
        </MemoryRouter>
      );

      const ticketsInput = screen.getByLabelText(/tickets|quantity/i);
      await user.clear(ticketsInput);
      await user.type(ticketsInput, '2');
      await user.click(screen.getByRole('button', { name: /book tickets/i }));

      await user.click(screen.getByRole('link', { name: /switch to event b/i }));
      expect(screen.getByRole('heading', { name: 'React India' })).toBeInTheDocument();
      expect(screen.getByText('120')).toBeInTheDocument();

      resolveStaleBooking({
        booking: {
          id: 'bkg-stale-a',
          tickets: 2,
          unitPriceAtBooking: 1500,
          totalPrice: 3000,
          status: 'confirmed',
        },
      });

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'React India' })).toBeInTheDocument();
      });

      expect(screen.queryByText(/bkg-stale-a/)).not.toBeInTheDocument();
      expect(screen.queryByText(/booking summary/i)).not.toBeInTheDocument();
      expect(screen.getByText('120')).toBeInTheDocument();
      expect(screen.queryByText('118')).not.toBeInTheDocument();
    });
  });
});

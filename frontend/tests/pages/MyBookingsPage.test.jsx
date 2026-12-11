import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import MyBookingsPage from '../../src/pages/MyBookingsPage.jsx';
import * as bookingApi from '../../src/api/bookingApi.js';

vi.mock('../../src/api/bookingApi.js', () => ({
  bookTickets: vi.fn(),
  getMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

const sampleBookings = [
  {
    id: 'bkg-1',
    userId: 'u1',
    eventId: 'evt-1',
    tickets: 2,
    unitPriceAtBooking: 1500,
    totalPrice: 3000,
    bookedAt: '2026-12-10T10:00:00.000Z',
    status: 'confirmed',
    cancelledAt: null,
    event: {
      id: 'evt-1',
      eventCode: 'EVT-001',
      name: 'Sunburn Arena',
      venue: 'Vagator, Goa',
      category: 'concert',
      dateTime: '2026-12-20T13:30:00.000Z',
      ticketPrice: 1500,
      isDeleted: false,
    },
  },
  {
    id: 'bkg-2',
    userId: 'u1',
    eventId: 'evt-2',
    tickets: 1,
    unitPriceAtBooking: 0,
    totalPrice: 0,
    bookedAt: '2026-12-09T09:00:00.000Z',
    status: 'cancelled',
    cancelledAt: '2026-12-09T12:00:00.000Z',
    event: {
      id: 'evt-2',
      eventCode: 'EVT-002',
      name: 'React India',
      venue: 'Bengaluru',
      category: 'conference',
      dateTime: '2026-12-22T04:30:00.000Z',
      ticketPrice: 0,
      isDeleted: false,
    },
  },
];

function renderMyBookingsPage() {
  return render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>
  );
}

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows loading state while fetching bookings', () => {
    bookingApi.getMyBookings.mockImplementationOnce(() => new Promise(() => {}));

    renderMyBookingsPage();

    expect(screen.getByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    expect(screen.getByText(/loading bookings/i)).toBeInTheDocument();
  });

  it('renders bookings with event metadata, IST date, total price, and status', async () => {
    bookingApi.getMyBookings.mockResolvedValueOnce({ bookings: sampleBookings });

    renderMyBookingsPage();

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText(/EVT-001/)).toBeInTheDocument();
    expect(screen.getByText(/Vagator, Goa/)).toBeInTheDocument();
    expect(screen.getByText(/3,?000/)).toBeInTheDocument();
    expect(screen.getByText(/^confirmed$/i)).toBeInTheDocument();

    expect(screen.getByText('React India')).toBeInTheDocument();
    expect(screen.getByText(/^free$/i)).toBeInTheDocument();
    expect(screen.getByText(/^cancelled$/i)).toBeInTheDocument();
  });

  it('renders empty state when user has no bookings', async () => {
    bookingApi.getMyBookings.mockResolvedValueOnce({ bookings: [] });

    renderMyBookingsPage();

    expect(await screen.findByText(/no bookings found/i)).toBeInTheDocument();
  });

  it('renders error alert when fetching bookings fails', async () => {
    bookingApi.getMyBookings.mockRejectedValueOnce(new Error('Failed to load bookings'));

    renderMyBookingsPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load bookings/i);
  });

  it('allows cancelling an upcoming confirmed booking and updates status to cancelled', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    bookingApi.getMyBookings.mockResolvedValueOnce({ bookings: [sampleBookings[0]] });
    bookingApi.cancelBooking.mockResolvedValueOnce({
      booking: {
        ...sampleBookings[0],
        status: 'cancelled',
        cancelledAt: '2026-12-11T12:05:00.000Z',
      },
    });

    renderMyBookingsPage();

    const cancelButton = await screen.findByRole('button', { name: /cancel booking/i });
    await user.click(cancelButton);

    await waitFor(() => {
      expect(bookingApi.cancelBooking).toHaveBeenCalledWith('bkg-1');
    });

    expect(await screen.findByText(/^cancelled$/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('does not allow cancelling a started event booking or already cancelled booking', async () => {
    const startedConfirmedBooking = {
      ...sampleBookings[0],
      id: 'bkg-started',
      event: {
        ...sampleBookings[0].event,
        dateTime: '2026-12-10T10:00:00.000Z',
      },
    };
    bookingApi.getMyBookings.mockResolvedValueOnce({
      bookings: [startedConfirmedBooking, sampleBookings[1]],
    });

    renderMyBookingsPage();

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('displays error alert when cancellation fails', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    bookingApi.getMyBookings.mockResolvedValueOnce({ bookings: [sampleBookings[0]] });
    bookingApi.cancelBooking.mockRejectedValueOnce(
      new Error('Cannot cancel a booking after the event has started')
    );

    renderMyBookingsPage();

    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /cannot cancel a booking after the event has started/i
    );
  });

  it('hides cancel button when event date is missing (fail-safe) and renders soft-deleted events safely', async () => {
    const missingDateBooking = {
      ...sampleBookings[0],
      id: 'bkg-missing-date',
      event: null,
    };
    const deletedEventBooking = {
      ...sampleBookings[0],
      id: 'bkg-deleted-evt',
      event: {
        ...sampleBookings[0].event,
        isDeleted: true,
        dateTime: '2026-12-10T10:00:00.000Z',
      },
    };
    bookingApi.getMyBookings.mockResolvedValueOnce({
      bookings: [missingDateBooking, deletedEventBooking],
    });

    renderMyBookingsPage();

    expect(await screen.findByText(/event unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/event removed/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });
});

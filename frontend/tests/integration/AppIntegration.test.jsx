import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import App from '../../src/App.jsx';
import { AUTH_STORAGE_KEY } from '../../src/context/AuthContext.jsx';
import { markEventStale } from '../../src/utils/staleEvents.js';

function BackButtonProbe() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Browser Back
    </button>
  );
}

function setPersistedUser(role = 'user') {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      token: 'jwt-valid-token',
      user: {
        id: 'u1',
        name: role === 'admin' ? 'Platform Admin' : 'Aarav',
        email: role === 'admin' ? 'admin@example.com' : 'aarav@example.com',
        role,
      },
    })
  );
}

function jsonResponse(status, body) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

describe('App Integration — Auth, Booking & Admin Flows', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    global.fetch = vi.fn();
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'));
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    global.fetch = originalFetch;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('Authentication Integration', () => {
    it('redirects unauthenticated users from protected routes to /login', () => {
      render(
        <MemoryRouter initialEntries={['/my-bookings']}>
          <App />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { name: /sign in|login/i })).toBeInTheDocument();
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('supports authenticated navigation from HomePage to My Bookings', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      setPersistedUser('user');

      global.fetch.mockImplementation((url) => {
        if (url.endsWith('/events')) {
          return jsonResponse(200, { success: true, data: { events: [] } });
        }
        if (url.endsWith('/bookings/me')) {
          return jsonResponse(200, { success: true, data: { bookings: [] } });
        }
        return jsonResponse(404, { success: false, message: 'Not found' });
      });

      render(
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      );

      expect(await screen.findByText(/no events found/i)).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: /my bookings/i }));

      expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
      expect(await screen.findByText(/no bookings found/i)).toBeInTheDocument();
    });

    it('clears persisted session and redirects to /login when API returns HTTP 401', async () => {
      setPersistedUser('user');

      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          success: false,
          message: 'Token expired',
          error: { code: 'UNAUTHORIZED' },
        }),
      });

      render(
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      );

      expect(await screen.findByRole('heading', { name: /sign in|login/i })).toBeInTheDocument();
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    });

    it('sends Authorization Bearer token on initial GET /events under StrictMode when session is persisted', async () => {
      setPersistedUser('admin');

      global.fetch.mockImplementation((url) => {
        if (url.endsWith('/events')) {
          return jsonResponse(200, { success: true, data: { events: [] } });
        }
        return jsonResponse(404, { success: false, message: 'Not found' });
      });

      render(
        <StrictMode>
          <MemoryRouter initialEntries={['/']}>
            <App />
          </MemoryRouter>
        </StrictMode>
      );

      await waitFor(() => {
        const eventsCalls = global.fetch.mock.calls.filter(([url]) =>
          url.endsWith('/events')
        );
        expect(eventsCalls.length).toBeGreaterThanOrEqual(1);
        for (const [, options] of eventsCalls) {
          expect(options?.headers?.Authorization).toBe('Bearer jwt-valid-token');
        }
      });
    });
  });

  describe('Booking Integration', () => {
    it('completes event discovery -> event details -> booking -> My Bookings flow', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      setPersistedUser('user');

      const upcomingEvent = {
        id: 'evt-1',
        eventCode: 'EVT-001',
        name: 'Sunburn Arena',
        venue: 'Vagator, Goa',
        category: 'concert',
        dateTime: '2026-12-20T13:30:00.000Z',
        ticketPrice: 1500,
        seatsAvailable: 10,
        isDeleted: false,
      };

      global.fetch.mockImplementation((url, options) => {
        if (url.endsWith('/events') && options?.method === 'GET') {
          return jsonResponse(200, { success: true, data: { events: [upcomingEvent] } });
        }
        if (url.endsWith('/events/evt-1/book') && options?.method === 'POST') {
          return jsonResponse(201, {
            success: true,
            data: {
              booking: {
                id: 'bkg-101',
                userId: 'u1',
                eventId: 'evt-1',
                tickets: 2,
                unitPriceAtBooking: 1500,
                totalPrice: 3000,
                bookedAt: '2026-12-11T12:00:00.000Z',
                status: 'confirmed',
                cancelledAt: null,
              },
            },
          });
        }
        if (url.endsWith('/bookings/me') && options?.method === 'GET') {
          return jsonResponse(200, {
            success: true,
            data: {
              bookings: [
                {
                  id: 'bkg-101',
                  userId: 'u1',
                  eventId: 'evt-1',
                  tickets: 2,
                  unitPriceAtBooking: 1500,
                  totalPrice: 3000,
                  bookedAt: '2026-12-11T12:00:00.000Z',
                  status: 'confirmed',
                  cancelledAt: null,
                  event: { ...upcomingEvent, seatsAvailable: 8 },
                },
              ],
            },
          });
        }
        return jsonResponse(404, { success: false, message: 'Not found' });
      });

      render(
        <MemoryRouter initialEntries={['/']}>
          <App />
        </MemoryRouter>
      );

      expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
      await user.click(screen.getByRole('link', { name: /view details/i }));

      expect(await screen.findByRole('heading', { name: 'Sunburn Arena' })).toBeInTheDocument();
      const ticketsInput = screen.getByLabelText(/tickets|quantity/i);
      await user.clear(ticketsInput);
      await user.type(ticketsInput, '2');
      await user.click(screen.getByRole('button', { name: /book tickets/i }));

      expect(await screen.findByText(/bkg-101/)).toBeInTheDocument();
      expect(screen.getByText('8')).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: /my bookings/i }));

      expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
      expect(screen.getByText(/bkg-101/)).toBeInTheDocument();
      expect(screen.getByText(/3,?000/)).toBeInTheDocument();
      expect(screen.getByText(/^confirmed$/i)).toBeInTheDocument();
    });

    it('shows fresh seat availability when returning to EventDetailsPage via browser history back after booking', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      setPersistedUser('user');

      let currentSeats = 10;
      const makeEvent = () => ({
        id: 'evt-1',
        eventCode: 'EVT-001',
        name: 'Sunburn Arena',
        venue: 'Vagator, Goa',
        category: 'concert',
        dateTime: '2026-12-20T13:30:00.000Z',
        ticketPrice: 1500,
        seatsAvailable: currentSeats,
        isDeleted: false,
      });

      global.fetch.mockImplementation((url, options) => {
        if (url.endsWith('/events') && options?.method === 'GET') {
          return jsonResponse(200, { success: true, data: { events: [makeEvent()] } });
        }
        if (url.endsWith('/events/evt-1/book') && options?.method === 'POST') {
          currentSeats = 8;
          return jsonResponse(201, {
            success: true,
            data: {
              booking: {
                id: 'bkg-102',
                tickets: 2,
                unitPriceAtBooking: 1500,
                totalPrice: 3000,
                status: 'confirmed',
              },
            },
          });
        }
        if (url.endsWith('/bookings/me')) {
          return jsonResponse(200, { success: true, data: { bookings: [] } });
        }
        return jsonResponse(404, { success: false, message: 'Not found' });
      });

      render(
        <MemoryRouter initialEntries={['/']}>
          <BackButtonProbe />
          <App />
        </MemoryRouter>
      );

      expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
      await user.click(screen.getByRole('link', { name: /view details/i }));

      const ticketsInput = await screen.findByLabelText(/tickets|quantity/i);
      await user.clear(ticketsInput);
      await user.type(ticketsInput, '2');
      await user.click(screen.getByRole('button', { name: /book tickets/i }));
      expect(await screen.findByText('8')).toBeInTheDocument();

      // Navigate away to My Bookings, then simulate browser Back to /events/evt-1
      await user.click(screen.getByRole('link', { name: /my bookings/i }));
      expect(await screen.findByRole('heading', { name: /my bookings/i })).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /browser back/i }));

      await waitFor(() => {
        expect(screen.getByText('8')).toBeInTheDocument();
      });
      expect(screen.queryByText('10')).not.toBeInTheDocument();
    });

    it('shows restored seat availability when returning to EventDetailsPage via browser history back after cancelling in My Bookings', async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      setPersistedUser('user');

      let currentSeats = 10;
      let bookingStatus = 'confirmed';
      const makeEvent = () => ({
        id: 'evt-1',
        eventCode: 'EVT-001',
        name: 'Sunburn Arena',
        venue: 'Vagator, Goa',
        category: 'concert',
        dateTime: '2026-12-20T13:30:00.000Z',
        ticketPrice: 1500,
        seatsAvailable: currentSeats,
        isDeleted: false,
      });

      global.fetch.mockImplementation((url, options) => {
        if (url.endsWith('/events') && options?.method === 'GET') {
          return jsonResponse(200, { success: true, data: { events: [makeEvent()] } });
        }
        if (url.endsWith('/events/evt-1/book') && options?.method === 'POST') {
          currentSeats = 8;
          return jsonResponse(201, {
            success: true,
            data: {
              booking: {
                id: 'bkg-103',
                tickets: 2,
                unitPriceAtBooking: 1500,
                totalPrice: 3000,
                status: 'confirmed',
              },
            },
          });
        }
        if (url.endsWith('/bookings/me') && options?.method === 'GET') {
          return jsonResponse(200, {
            success: true,
            data: {
              bookings: [
                {
                  id: 'bkg-103',
                  userId: 'u1',
                  eventId: 'evt-1',
                  tickets: 2,
                  unitPriceAtBooking: 1500,
                  totalPrice: 3000,
                  bookedAt: '2026-12-11T12:00:00.000Z',
                  status: bookingStatus,
                  cancelledAt: null,
                  event: makeEvent(),
                },
              ],
            },
          });
        }
        if (url.endsWith('/bookings/bkg-103/cancel') && options?.method === 'POST') {
          bookingStatus = 'cancelled';
          currentSeats = 10;
          return jsonResponse(200, {
            success: true,
            data: {
              booking: {
                id: 'bkg-103',
                status: 'cancelled',
                cancelledAt: '2026-12-11T12:05:00.000Z',
              },
            },
          });
        }
        return jsonResponse(404, { success: false, message: 'Not found' });
      });

      render(
        <MemoryRouter initialEntries={['/']}>
          <BackButtonProbe />
          <App />
        </MemoryRouter>
      );

      expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
      await user.click(screen.getByRole('link', { name: /view details/i }));

      const ticketsInput = await screen.findByLabelText(/tickets|quantity/i);
      await user.clear(ticketsInput);
      await user.type(ticketsInput, '2');
      await user.click(screen.getByRole('button', { name: /book tickets/i }));
      expect(await screen.findByText('8')).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: /my bookings/i }));
      await user.click(await screen.findByRole('button', { name: /cancel booking/i }));
      expect(await screen.findByText(/^cancelled$/i)).toBeInTheDocument();

      await user.click(screen.getByRole('button', { name: /browser back/i }));

      await waitFor(() => {
        expect(screen.getByText('10')).toBeInTheDocument();
      });
      expect(screen.queryByText('8')).not.toBeInTheDocument();
    });

    it('preserves stale event marker when refresh fails and clears it only after a subsequent refresh succeeds', async () => {
      setPersistedUser('user');
      markEventStale('evt-1');

      const staleEvent = {
        id: 'evt-1',
        eventCode: 'EVT-001',
        name: 'Sunburn Arena',
        venue: 'Vagator, Goa',
        category: 'concert',
        dateTime: '2026-12-20T13:30:00.000Z',
        ticketPrice: 1500,
        seatsAvailable: 8,
        isDeleted: false,
      };

      global.fetch
        .mockResolvedValueOnce(
          jsonResponse(500, { success: false, message: 'Server error' })
        )
        .mockResolvedValueOnce(
          jsonResponse(200, {
            success: true,
            data: { events: [{ ...staleEvent, seatsAvailable: 10 }] },
          })
        );

      const { unmount } = render(
        <MemoryRouter
          initialEntries={[{ pathname: '/events/evt-1', state: { event: staleEvent } }]}
        >
          <App />
        </MemoryRouter>
      );

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledTimes(1);
      });

      expect(screen.getByText('8')).toBeInTheDocument();
      expect(JSON.parse(sessionStorage.getItem('incubyte_stale_events') || '[]')).toContain(
        'evt-1'
      );

      unmount();

      render(
        <MemoryRouter
          initialEntries={[{ pathname: '/events/evt-1', state: { event: staleEvent } }]}
        >
          <App />
        </MemoryRouter>
      );

      expect(await screen.findByText('10')).toBeInTheDocument();
      expect(sessionStorage.getItem('incubyte_stale_events')).toBeNull();
    });

    it('refreshes stale event availability reliably under React 18 StrictMode', async () => {
      setPersistedUser('user');
      markEventStale('evt-1');

      const staleEvent = {
        id: 'evt-1',
        eventCode: 'EVT-001',
        name: 'Sunburn Arena',
        venue: 'Vagator, Goa',
        category: 'concert',
        dateTime: '2026-12-20T13:30:00.000Z',
        ticketPrice: 1500,
        seatsAvailable: 8,
        isDeleted: false,
      };

      global.fetch.mockImplementation((url) => {
        if (url.endsWith('/events')) {
          return jsonResponse(200, {
            success: true,
            data: { events: [{ ...staleEvent, seatsAvailable: 10 }] },
          });
        }
        return jsonResponse(404, { success: false, message: 'Not found' });
      });

      render(
        <StrictMode>
          <MemoryRouter
            initialEntries={[{ pathname: '/events/evt-1', state: { event: staleEvent } }]}
          >
            <App />
          </MemoryRouter>
        </StrictMode>
      );

      expect(await screen.findByText('10')).toBeInTheDocument();
      expect(screen.queryByText('8')).not.toBeInTheDocument();
    });
  });

  describe('Admin Integration', () => {
    it('allows authenticated admin to access /admin and load events', async () => {
      setPersistedUser('admin');

      global.fetch.mockResolvedValueOnce(
        jsonResponse(200, {
          success: true,
          data: {
            events: [
              {
                id: 'evt-1',
                eventCode: 'EVT-001',
                name: 'Sunburn Arena',
                venue: 'Goa',
                category: 'concert',
                dateTime: '2026-12-20T13:30:00.000Z',
                ticketPrice: 1500,
                seatsAvailable: 40,
              },
            ],
          },
        })
      );

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <App />
        </MemoryRouter>
      );

      expect(screen.getByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
      expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
    });

    it('redirects normal authenticated user away from /admin to /', async () => {
      setPersistedUser('user');

      global.fetch.mockResolvedValueOnce(
        jsonResponse(200, { success: true, data: { events: [] } })
      );

      render(
        <MemoryRouter initialEntries={['/admin']}>
          <App />
        </MemoryRouter>
      );

      expect(screen.queryByRole('heading', { name: /admin dashboard/i })).not.toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'TDD Kata: Event Ticket Booking System' })
      ).toBeInTheDocument();
      expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
    });
  });
});

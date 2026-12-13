import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AdminDashboardPage from '../../src/pages/AdminDashboardPage.jsx';
import AdminRoute from '../../src/components/AdminRoute.jsx';
import { AuthContext } from '../../src/context/AuthContext.jsx';
import * as eventApi from '../../src/api/eventApi.js';

vi.mock('../../src/api/eventApi.js', () => ({
  getEvents: vi.fn(),
  searchEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

const sampleEvents = [
  {
    id: 'evt-1',
    eventCode: 'EVT-001',
    name: 'Sunburn Arena',
    venue: 'Vagator, Goa',
    category: 'concert',
    dateTime: '2026-12-20T13:30:00.000Z',
    ticketPrice: 1500,
    seatsAvailable: 40,
  },
];

function renderAdminDashboard(role = 'admin') {
  return render(
    <AuthContext.Provider
      value={{
        user: { id: 'u1', name: 'Admin', email: 'admin@example.com', role },
        token: 'jwt-token',
        isAuthenticated: true,
        isLoading: false,
      }}
    >
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <AdminDashboardPage />
              </AdminRoute>
            }
          />
          <Route path="/" element={<div>Events Home</div>} />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('AdminDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects non-admin users away from /admin', () => {
    renderAdminDashboard('user');

    expect(screen.getByText('Events Home')).toBeInTheDocument();
    expect(eventApi.getEvents).not.toHaveBeenCalled();
  });

  it('shows loading state and renders events fetched on mount', async () => {
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });

    renderAdminDashboard('admin');

    expect(screen.getByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
  });

  it('renders empty state when no events exist and error alert on fetch failure', async () => {
    eventApi.getEvents.mockResolvedValueOnce({ events: [] });
    const { unmount } = renderAdminDashboard('admin');

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
    unmount();

    eventApi.getEvents.mockRejectedValueOnce(new Error('Failed to load events'));
    renderAdminDashboard('admin');

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load events/i);
  });

  it('validates create event form before calling createEvent', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: [] });

    renderAdminDashboard('admin');
    await screen.findByText(/no events found/i);

    await user.click(screen.getByRole('button', { name: /create event/i }));

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(eventApi.createEvent).not.toHaveBeenCalled();
  });

  it('creates a new event and adds it to the list', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: [] });
    const createdEvent = {
      id: 'evt-2',
      eventCode: 'CONF-02',
      name: 'React Summit',
      venue: 'Bengaluru',
      category: 'conference',
      dateTime: '2026-12-25T09:30:00.000Z',
      ticketPrice: 999,
      seatsAvailable: 150,
    };
    eventApi.createEvent.mockResolvedValueOnce({ event: createdEvent });

    renderAdminDashboard('admin');
    await screen.findByText(/no events found/i);

    await user.type(screen.getByLabelText(/event code/i), 'CONF-02');
    await user.type(screen.getByLabelText(/^event name/i), 'React Summit');
    await user.type(screen.getByLabelText(/venue/i), 'Bengaluru');
    await user.selectOptions(screen.getByLabelText(/category/i), 'conference');
    await user.type(screen.getByLabelText(/date & time/i), '2026-12-25T15:00');
    await user.clear(screen.getByLabelText(/ticket price/i));
    await user.type(screen.getByLabelText(/ticket price/i), '999');
    await user.clear(screen.getByLabelText(/seats available/i));
    await user.type(screen.getByLabelText(/seats available/i), '150');

    await user.click(screen.getByRole('button', { name: /create event/i }));

    await waitFor(() => {
      expect(eventApi.createEvent).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'CONF-02',
          name: 'React Summit',
          venue: 'Bengaluru',
          category: 'conference',
          ticketPrice: 999,
          seatsAvailable: 150,
        })
      );
    });

    expect(await screen.findByText('React Summit')).toBeInTheDocument();
  });

  it('edits an existing event without sending seatsAvailable in PUT payload', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    eventApi.updateEvent.mockResolvedValueOnce({
      event: { ...sampleEvents[0], name: 'Sunburn Goa 2026', ticketPrice: 2000 },
    });

    renderAdminDashboard('admin');
    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /edit/i }));

    const nameInput = screen.getByLabelText(/^event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Sunburn Goa 2026');

    const priceInput = screen.getByLabelText(/ticket price/i);
    await user.clear(priceInput);
    await user.type(priceInput, '2000');

    await user.click(screen.getByRole('button', { name: /update event/i }));

    await waitFor(() => {
      expect(eventApi.updateEvent).toHaveBeenCalledTimes(1);
    });

    const [calledId, calledUpdates] = eventApi.updateEvent.mock.calls[0];
    expect(calledId).toBe('evt-1');
    expect(calledUpdates).toEqual(
      expect.objectContaining({
        name: 'Sunburn Goa 2026',
        ticketPrice: 2000,
      })
    );
    expect(calledUpdates).not.toHaveProperty('seatsAvailable');

    expect(await screen.findByText('Sunburn Goa 2026')).toBeInTheDocument();
  });

  it('deletes an event and removes it from the list', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    eventApi.deleteEvent.mockResolvedValueOnce({ id: 'evt-1' });

    renderAdminDashboard('admin');
    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /delete/i }));

    await waitFor(() => {
      expect(eventApi.deleteEvent).toHaveBeenCalledWith('evt-1');
    });

    expect(screen.queryByText('Sunburn Arena')).not.toBeInTheDocument();
    expect(screen.getByText(/no events found/i)).toBeInTheDocument();
  });

  it('displays API error alert when create, update, or delete fails', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    eventApi.createEvent.mockRejectedValueOnce(new Error('Duplicate event code'));
    eventApi.updateEvent.mockRejectedValueOnce(new Error('Update failed'));
    eventApi.deleteEvent.mockRejectedValueOnce(new Error('Forbidden'));

    renderAdminDashboard('admin');
    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    // Create failure
    await user.type(screen.getByLabelText(/event code/i), 'EVT-001');
    await user.type(screen.getByLabelText(/^event name/i), 'Duplicate Event');
    await user.type(screen.getByLabelText(/venue/i), 'Goa');
    await user.type(screen.getByLabelText(/date & time/i), '2026-12-25T15:00');
    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/duplicate event code/i);

    // Update failure
    await user.click(screen.getByRole('button', { name: /edit/i }));
    await user.click(screen.getByRole('button', { name: /update event/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/update failed/i);

    // Delete failure
    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(await screen.findByText(/forbidden/i)).toBeInTheDocument();
  });

  it('renders Add Seats control for existing events and validates positive integer input', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });

    renderAdminDashboard('admin');
    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    const seatsInput = screen.getByLabelText(/seats to add for sunburn arena/i);
    const addSeatsButton = screen.getByRole('button', { name: /add seats/i });

    // Empty submission
    await user.click(addSeatsButton);
    expect(screen.getByRole('alert')).toHaveTextContent(/positive whole number/i);
    expect(eventApi.addSeats).not.toHaveBeenCalled();

    // Zero
    await user.type(seatsInput, '0');
    await user.click(addSeatsButton);
    expect(screen.getByRole('alert')).toHaveTextContent(/positive whole number/i);
    expect(eventApi.addSeats).not.toHaveBeenCalled();

    // Negative integer
    await user.clear(seatsInput);
    await user.type(seatsInput, '-5');
    await user.click(addSeatsButton);
    expect(screen.getByRole('alert')).toHaveTextContent(/positive whole number/i);
    expect(eventApi.addSeats).not.toHaveBeenCalled();

    // Decimal
    await user.clear(seatsInput);
    await user.type(seatsInput, '2.5');
    await user.click(addSeatsButton);
    expect(screen.getByRole('alert')).toHaveTextContent(/positive whole number/i);
    expect(eventApi.addSeats).not.toHaveBeenCalled();
  });

  it('adds seats to an event, updates availability, and shows loading state without duplicate submissions', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });

    let resolveAddSeats;
    eventApi.addSeats.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveAddSeats = resolve;
        })
    );

    renderAdminDashboard('admin');
    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText(/seats:\s*40/i)).toBeInTheDocument();

    const seatsInput = screen.getByLabelText(/seats to add for sunburn arena/i);
    await user.type(seatsInput, '25');

    const addSeatsButton = screen.getByRole('button', { name: /add seats/i });
    await user.click(addSeatsButton);

    expect(eventApi.addSeats).toHaveBeenCalledTimes(1);
    expect(eventApi.addSeats).toHaveBeenCalledWith('evt-1', 25);

    const loadingButton = screen.getByRole('button', { name: /adding\.\.\./i });
    expect(loadingButton).toBeDisabled();
    expect(seatsInput).toBeDisabled();

    // Duplicate click while pending should not trigger another API call
    await user.click(loadingButton);
    expect(eventApi.addSeats).toHaveBeenCalledTimes(1);

    resolveAddSeats({
      event: { ...sampleEvents[0], seatsAvailable: 65 },
    });

    expect(await screen.findByText(/seats:\s*65/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add seats/i })).toBeEnabled();
    expect(seatsInput).toHaveValue(null);
  });

  it('displays API error alert when addSeats fails without hiding the event list', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    eventApi.addSeats.mockRejectedValueOnce(
      new Error('Cannot add seats to an event that has already started')
    );

    renderAdminDashboard('admin');
    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    const seatsInput = screen.getByLabelText(/seats to add for sunburn arena/i);
    await user.type(seatsInput, '10');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /cannot add seats to an event that has already started/i
    );
    expect(screen.getByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText(/seats:\s*40/i)).toBeInTheDocument();
  });
});

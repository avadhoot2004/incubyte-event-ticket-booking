import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import HomePage from '../../src/pages/HomePage.jsx';
import * as eventApi from '../../src/api/eventApi.js';

vi.mock('../../src/api/eventApi.js', () => ({
  getEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

const sampleEvents = [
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
  {
    id: 'evt-2',
    eventCode: 'EVT-002',
    name: 'React India',
    venue: 'Bengaluru',
    category: 'conference',
    dateTime: '2026-12-22T04:30:00.000Z',
    ticketPrice: 0,
    seatsAvailable: 120,
  },
];

function renderHomePage() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>
  );
}

describe('HomePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('preserves the application heading and shows loading state while fetching events', () => {
    eventApi.getEvents.mockImplementation(() => new Promise(() => {}));

    renderHomePage();

    expect(
      screen.getByRole('heading', { name: 'TDD Kata: Event Ticket Booking System' })
    ).toBeInTheDocument();
    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
  });

  it('fetches and renders events from getEvents on mount', async () => {
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });

    renderHomePage();

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText('React India')).toBeInTheDocument();
    expect(eventApi.getEvents).toHaveBeenCalledTimes(1);
  });

  it('renders empty state when no events are returned', async () => {
    eventApi.getEvents.mockResolvedValueOnce({ events: [] });

    renderHomePage();

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('renders error state when fetching events fails', async () => {
    eventApi.getEvents.mockRejectedValueOnce(new Error('Failed to load events'));

    renderHomePage();

    expect(await screen.findByRole('alert')).toHaveTextContent(/failed to load events/i);
  });

  it('searches with combined filters via eventApi.searchEvents and resets via eventApi.getEvents', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValue({ events: sampleEvents });
    eventApi.searchEvents.mockResolvedValueOnce({ events: [sampleEvents[0]] });

    renderHomePage();

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText('React India')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/name/i), 'Sunburn');
    await user.type(screen.getByLabelText(/venue/i), 'Goa');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(eventApi.searchEvents).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Sunburn',
          venue: 'Goa',
          category: 'concert',
        })
      );
    });

    expect(screen.getByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.queryByText('React India')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset|clear/i }));

    await waitFor(() => {
      expect(eventApi.getEvents).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText('React India')).toBeInTheDocument();
  });

  it('displays loading state while search request is pending', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    eventApi.searchEvents.mockImplementationOnce(() => new Promise(() => {}));

    renderHomePage();

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/name/i), 'Sunburn');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(screen.getByText(/loading events/i)).toBeInTheDocument();
  });

  it('displays empty state when search returns an empty array', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    eventApi.searchEvents.mockResolvedValueOnce({ events: [] });

    renderHomePage();

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/name/i), 'NonExistent');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });

  it('displays error state when search request rejects', async () => {
    const user = userEvent.setup();
    eventApi.getEvents.mockResolvedValueOnce({ events: sampleEvents });
    eventApi.searchEvents.mockRejectedValueOnce(new Error('Search failed'));

    renderHomePage();

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/name/i), 'Sunburn');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/search failed/i);
  });
});

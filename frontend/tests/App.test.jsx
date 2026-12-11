import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';
import { AUTH_STORAGE_KEY } from '../src/context/AuthContext.jsx';
import * as eventApi from '../src/api/eventApi.js';

vi.mock('../src/api/eventApi.js', () => ({
  getEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

describe('Unit 1/4 — App Branding & Authenticated Landing Smoke Test', () => {
  beforeEach(() => {
    localStorage.clear();
    eventApi.getEvents.mockResolvedValue([]);
  });

  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders the application branding "TDD Kata: Event Ticket Booking System" for authenticated users', async () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'jwt-smoke',
        user: { id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'user' },
      })
    );

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: 'TDD Kata: Event Ticket Booking System' })
    ).toBeInTheDocument();

    expect(await screen.findByText(/no events found/i)).toBeInTheDocument();
  });
});

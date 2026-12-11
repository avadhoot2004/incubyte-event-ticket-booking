import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';
import { AUTH_STORAGE_KEY } from '../src/context/AuthContext.jsx';

describe('Unit 1/4 — App Branding & Authenticated Landing Smoke Test', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('renders the application branding "TDD Kata: Event Ticket Booking System" for authenticated users', () => {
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
  });
});

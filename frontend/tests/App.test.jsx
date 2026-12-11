import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';

describe('Unit 1 — Frontend Scaffold Smoke Test', () => {
  it('renders the application branding "TDD Kata: Event Ticket Booking System"', () => {
    render(
      <MemoryRouter>
        <App />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: 'TDD Kata: Event Ticket Booking System' })
    ).toBeInTheDocument();
  });
});

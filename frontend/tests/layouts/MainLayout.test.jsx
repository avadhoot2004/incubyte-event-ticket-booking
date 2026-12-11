import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../../src/context/AuthContext.jsx';
import MainLayout from '../../src/layouts/MainLayout.jsx';

function renderLayout(authValue) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <MainLayout>
          <div>Page Content</div>
        </MainLayout>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Unit 4 — MainLayout', () => {
  it('renders branding and Login/Register links when unauthenticated', () => {
    renderLayout({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      logout: vi.fn(),
    });

    expect(screen.getByText('Incubyte Event Ticket Booking')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /login/i })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: /register/i })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('button', { name: /logout/i })).not.toBeInTheDocument();
    expect(screen.getByText('Page Content')).toBeInTheDocument();
  });

  it('displays user name, user navigation, and working Logout for authenticated user', async () => {
    const user = userEvent.setup();
    const logout = vi.fn();

    renderLayout({
      user: { id: 'u1', name: 'Aarav Sharma', email: 'aarav@example.com', role: 'user' },
      token: 'jwt',
      isAuthenticated: true,
      isLoading: false,
      logout,
    });

    expect(screen.getByText(/Aarav Sharma/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /events/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /my bookings/i })).toHaveAttribute('href', '/my-bookings');
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /login/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /logout/i }));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('shows Admin link when authenticated user has role "admin"', () => {
    renderLayout({
      user: { id: 'a1', name: 'Platform Admin', email: 'admin@incubyte.local', role: 'admin' },
      token: 'jwt',
      isAuthenticated: true,
      isLoading: false,
      logout: vi.fn(),
    });

    expect(screen.getByText(/Platform Admin/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /admin/i })).toHaveAttribute('href', '/admin');
  });
});

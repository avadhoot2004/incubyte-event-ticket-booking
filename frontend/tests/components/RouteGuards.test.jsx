import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../../src/context/AuthContext.jsx';
import ProtectedRoute from '../../src/components/ProtectedRoute.jsx';
import AdminRoute from '../../src/components/AdminRoute.jsx';

function renderWithAuth(authValue, initialEntry) {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/" element={<div>Home Page</div>} />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <div>Protected Bookings Content</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <div>Admin Dashboard Content</div>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );
}

describe('Unit 3 — Route Guards (ProtectedRoute & AdminRoute)', () => {
  it('ProtectedRoute redirects unauthenticated users to /login', () => {
    renderWithAuth(
      { user: null, token: null, isAuthenticated: false, isLoading: false },
      '/my-bookings'
    );

    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Bookings Content')).not.toBeInTheDocument();
  });

  it('ProtectedRoute renders children for authenticated users', () => {
    renderWithAuth(
      {
        user: { id: 'u1', name: 'Aarav', email: 'a@b.com', role: 'user' },
        token: 'jwt',
        isAuthenticated: true,
        isLoading: false,
      },
      '/my-bookings'
    );

    expect(screen.getByText('Protected Bookings Content')).toBeInTheDocument();
  });

  it('AdminRoute allows role "admin"', () => {
    renderWithAuth(
      {
        user: { id: 'a1', name: 'Admin', email: 'admin@b.com', role: 'admin' },
        token: 'jwt',
        isAuthenticated: true,
        isLoading: false,
      },
      '/admin'
    );

    expect(screen.getByText('Admin Dashboard Content')).toBeInTheDocument();
  });

  it('AdminRoute denies role "user" and redirects away from /admin', () => {
    renderWithAuth(
      {
        user: { id: 'u1', name: 'Aarav', email: 'a@b.com', role: 'user' },
        token: 'jwt',
        isAuthenticated: true,
        isLoading: false,
      },
      '/admin'
    );

    expect(screen.queryByText('Admin Dashboard Content')).not.toBeInTheDocument();
    expect(screen.getByText('Home Page')).toBeInTheDocument();
  });

  it('Route guards handle authentication loading state without premature redirects', () => {
    renderWithAuth(
      { user: null, token: null, isAuthenticated: false, isLoading: true },
      '/my-bookings'
    );

    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
    expect(screen.queryByText('Protected Bookings Content')).not.toBeInTheDocument();

    renderWithAuth(
      { user: null, token: null, isAuthenticated: false, isLoading: true },
      '/admin'
    );

    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
    expect(screen.queryByText('Admin Dashboard Content')).not.toBeInTheDocument();
  });
});

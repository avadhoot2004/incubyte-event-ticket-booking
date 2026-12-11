import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth, AUTH_STORAGE_KEY } from '../../src/context/AuthContext.jsx';
import { apiClient } from '../../src/api/apiClient.js';

function AuthTestHarness() {
  const { user, token, isAuthenticated, isLoading, login, register, logout } = useAuth();

  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? 'authenticated' : 'unauthenticated'}</div>
      <div data-testid="auth-loading">{isLoading ? 'loading' : 'ready'}</div>
      <div data-testid="auth-user">{user ? `${user.name}:${user.role}` : 'none'}</div>
      <div data-testid="auth-token">{token || 'none'}</div>

      <button
        type="button"
        onClick={() =>
          login({ email: 'user@example.com', password: 'Password123' }).catch(() => {})
        }
      >
        Trigger Login
      </button>
      <button
        type="button"
        onClick={() =>
          register({ name: 'New User', email: 'new@example.com', password: 'Password123' }).catch(
            () => {}
          )
        }
      >
        Trigger Register
      </button>
      <button type="button" onClick={logout}>
        Trigger Logout
      </button>
      <button type="button" onClick={() => apiClient.get('/bookings/me').catch(() => {})}>
        Trigger Protected Call
      </button>
    </div>
  );
}

describe('Unit 3 — AuthContext', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts in unauthenticated state when no persisted session exists', () => {
    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('unauthenticated');
    expect(screen.getByTestId('auth-loading')).toHaveTextContent('ready');
    expect(screen.getByTestId('auth-user')).toHaveTextContent('none');
    expect(screen.getByTestId('auth-token')).toHaveTextContent('none');
  });

  it('restores session from persisted localStorage auth data', () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'persisted-jwt',
        user: { id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'user' },
      })
    );

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('auth-user')).toHaveTextContent('Aarav:user');
    expect(screen.getByTestId('auth-token')).toHaveTextContent('persisted-jwt');
  });

  it('handles login success and persists session, and keeps unauthenticated state on login failure', async () => {
    const user = userEvent.setup();

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({
        success: false,
        message: 'Invalid email or password',
        error: { code: 'UNAUTHORIZED' },
      }),
    });

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Trigger Login' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('unauthenticated');
    });
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        message: 'Login successful',
        data: {
          token: 'login-jwt-123',
          user: { id: 'u1', name: 'Aarav', email: 'user@example.com', role: 'user' },
        },
      }),
    });

    await user.click(screen.getByRole('button', { name: 'Trigger Login' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    });
    expect(screen.getByTestId('auth-user')).toHaveTextContent('Aarav:user');
    expect(JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY))).toMatchObject({
      token: 'login-jwt-123',
    });
  });

  it('handles registration success and failure', async () => {
    const user = userEvent.setup();

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({
        success: false,
        message: 'Email is already registered',
        error: { code: 'EMAIL_ALREADY_EXISTS' },
      }),
    });

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Trigger Register' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('unauthenticated');
    });

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        message: 'User registered successfully',
        data: {
          token: 'reg-jwt-456',
          user: { id: 'u2', name: 'New User', email: 'new@example.com', role: 'user' },
        },
      }),
    });

    await user.click(screen.getByRole('button', { name: 'Trigger Register' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    });
    expect(screen.getByTestId('auth-user')).toHaveTextContent('New User:user');
    expect(JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY))).toMatchObject({
      token: 'reg-jwt-456',
    });
  });

  it('logs out and clears persisted authentication data', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'persisted-jwt',
        user: { id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'user' },
      })
    );

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');

    await user.click(screen.getByRole('button', { name: 'Trigger Logout' }));

    expect(screen.getByTestId('auth-status')).toHaveTextContent('unauthenticated');
    expect(screen.getByTestId('auth-user')).toHaveTextContent('none');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('clears auth state when apiClient receives HTTP 401 via onUnauthorized callback', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: 'expired-jwt',
        user: { id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'user' },
      })
    );

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({
        success: false,
        message: 'Invalid or expired authentication token',
        error: { code: 'UNAUTHORIZED' },
      }),
    });

    render(
      <AuthProvider>
        <AuthTestHarness />
      </AuthProvider>
    );

    await user.click(screen.getByRole('button', { name: 'Trigger Protected Call' }));

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('unauthenticated');
    });
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });
});

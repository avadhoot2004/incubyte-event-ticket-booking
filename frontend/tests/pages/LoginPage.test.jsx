import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../../src/context/AuthContext.jsx';
import LoginPage from '../../src/pages/LoginPage.jsx';

function renderLoginPage(authOverrides = {}) {
  const defaultAuth = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    ...authOverrides,
  };

  render(
    <AuthContext.Provider value={defaultAuth}>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<div>Register Page</div>} />
          <Route path="/" element={<div>Dashboard Home</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

  return defaultAuth;
}

describe('Unit 4 — LoginPage', () => {
  it('renders email, password, visibility toggle, submit button, and register link', () => {
    renderLoginPage();

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute('type', 'password');
    expect(screen.getByRole('button', { name: /show password/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in|login/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /register/i })).toHaveAttribute('href', '/register');
  });

  it('toggles password visibility between password and text', async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('validates required fields and email format before calling login', async () => {
    const user = userEvent.setup();
    const auth = renderLoginPage();

    await user.click(screen.getByRole('button', { name: /sign in|login/i }));
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/email/i), 'not-an-email');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /sign in|login/i }));
    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('shows loading state, prevents duplicate submissions, and navigates to / on success', async () => {
    const user = userEvent.setup();
    let resolveLogin;
    const login = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );
    renderLoginPage({ login });

    await user.type(screen.getByLabelText(/email/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');

    const submitBtn = screen.getByRole('button', { name: /sign in|login/i });
    await user.click(submitBtn);

    expect(submitBtn).toBeDisabled();
    expect(login).toHaveBeenCalledTimes(1);
    expect(login).toHaveBeenCalledWith({ email: 'aarav@example.com', password: 'Password123' });

    await user.click(submitBtn);
    expect(login).toHaveBeenCalledTimes(1);

    resolveLogin({ token: 'jwt', user: { id: 'u1', name: 'Aarav', role: 'user' } });

    await waitFor(() => {
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    });
  });

  it('displays API error message when login fails', async () => {
    const user = userEvent.setup();
    const login = vi.fn().mockRejectedValue(new Error('Invalid email or password'));
    renderLoginPage({ login });

    await user.type(screen.getByLabelText(/email/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass123');
    await user.click(screen.getByRole('button', { name: /sign in|login/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password');
    });
  });

  it('redirects authenticated users away from /login to /', () => {
    renderLoginPage({
      isAuthenticated: true,
      user: { id: 'u1', name: 'Aarav', role: 'user' },
      token: 'jwt',
    });

    expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    expect(screen.queryByLabelText(/email/i)).not.toBeInTheDocument();
  });
});

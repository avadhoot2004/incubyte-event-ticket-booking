import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthContext } from '../../src/context/AuthContext.jsx';
import RegisterPage from '../../src/pages/RegisterPage.jsx';

function renderRegisterPage(authOverrides = {}) {
  const defaultAuth = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    register: vi.fn(),
    ...authOverrides,
  };

  render(
    <AuthContext.Provider value={defaultAuth}>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<div>Login Page</div>} />
          <Route path="/" element={<div>Dashboard Home</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

  return defaultAuth;
}

describe('Unit 4 — RegisterPage', () => {
  it('renders name, email, password, confirm password, submit button, and login link', () => {
    renderRegisterPage();

    expect(screen.getByLabelText(/full name|name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /create account|register/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /login/i })).toHaveAttribute('href', '/login');
  });

  it('validates required fields, email format, password length, and confirmation match', async () => {
    const user = userEvent.setup();
    const auth = renderRegisterPage();

    await user.click(screen.getByRole('button', { name: /create account|register/i }));
    expect(screen.getByText(/name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/email is required/i)).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/full name|name/i), 'Aarav');
    await user.type(screen.getByLabelText(/email/i), 'bad-email');
    await user.type(screen.getByLabelText(/^password$/i), 'short');
    await user.type(screen.getByLabelText(/confirm password/i), 'different');
    await user.click(screen.getByRole('button', { name: /create account|register/i }));

    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('shows loading state, prevents duplicate submissions, and navigates to / on success', async () => {
    const user = userEvent.setup();
    let resolveReg;
    const register = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveReg = resolve;
        })
    );
    renderRegisterPage({ register });

    await user.type(screen.getByLabelText(/full name|name/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/email/i), 'aarav@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123');

    const submitBtn = screen.getByRole('button', { name: /create account|register/i });
    await user.click(submitBtn);

    expect(submitBtn).toBeDisabled();
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
    });

    await user.click(submitBtn);
    expect(register).toHaveBeenCalledTimes(1);

    resolveReg({ token: 'jwt', user: { id: 'u1', name: 'Aarav Sharma', role: 'user' } });

    await waitFor(() => {
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    });
  });

  it('displays meaningful API error such as duplicate email on failure', async () => {
    const user = userEvent.setup();
    const register = vi.fn().mockRejectedValue(new Error('Email is already registered'));
    renderRegisterPage({ register });

    await user.type(screen.getByLabelText(/full name|name/i), 'Aarav Sharma');
    await user.type(screen.getByLabelText(/email/i), 'dup@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'Password123');
    await user.type(screen.getByLabelText(/confirm password/i), 'Password123');
    await user.click(screen.getByRole('button', { name: /create account|register/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Email is already registered');
    });
  });

  it('redirects authenticated users away from /register to /', () => {
    renderRegisterPage({
      isAuthenticated: true,
      user: { id: 'u1', name: 'Aarav', role: 'user' },
      token: 'jwt',
    });

    expect(screen.getByText('Dashboard Home')).toBeInTheDocument();
    expect(screen.queryByLabelText(/full name|name/i)).not.toBeInTheDocument();
  });
});

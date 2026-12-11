import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { register, login } from '../../src/api/authApi.js';

describe('Unit 2 — authApi', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('sends POST /auth/register with name, email, password and returns token + user', async () => {
    const mockAuthData = {
      token: 'jwt-reg-token',
      user: { id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'user' },
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        message: 'User registered successfully',
        data: mockAuthData,
      }),
    });

    const result = await register({
      name: 'Aarav',
      email: 'aarav@example.com',
      password: 'Password123',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/register$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Aarav',
          email: 'aarav@example.com',
          password: 'Password123',
        }),
      })
    );
    expect(result).toEqual(mockAuthData);
  });

  it('sends POST /auth/login with email, password and returns token + user', async () => {
    const mockAuthData = {
      token: 'jwt-login-token',
      user: { id: 'u1', name: 'Aarav', email: 'aarav@example.com', role: 'user' },
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        message: 'Login successful',
        data: mockAuthData,
      }),
    });

    const result = await login({
      email: 'aarav@example.com',
      password: 'Password123',
    });

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/login$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          email: 'aarav@example.com',
          password: 'Password123',
        }),
      })
    );
    expect(result).toEqual(mockAuthData);
  });
});

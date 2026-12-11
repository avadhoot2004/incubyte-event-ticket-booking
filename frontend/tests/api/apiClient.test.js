import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createApiClient, ApiError } from '../../src/api/apiClient.js';

describe('Unit 2 — apiClient', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('handles successful JSON response and unwraps data', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        message: 'Upcoming events fetched',
        data: { events: [{ id: '1', name: 'Craft Summit' }] },
      }),
    });

    const client = createApiClient({ baseUrl: 'http://localhost:5000/api' });
    const result = await client.get('/events');

    expect(global.fetch).toHaveBeenCalledWith(
      'http://localhost:5000/api/events',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      })
    );
    expect(result).toEqual({ events: [{ id: '1', name: 'Craft Summit' }] });
  });

  it('attaches Bearer JWT header when token is available', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, message: 'ok', data: { ok: true } }),
    });

    const client = createApiClient({
      baseUrl: '/api',
      getToken: () => 'jwt-token-123',
    });
    await client.get('/bookings/me');

    const [, options] = global.fetch.mock.calls[0];
    expect(options.headers.Authorization).toBe('Bearer jwt-token-123');
  });

  it('omits Authorization header when token is missing', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ success: true, message: 'ok', data: {} }),
    });

    const client = createApiClient({
      baseUrl: '/api',
      getToken: () => null,
    });
    await client.post('/auth/login', { email: 'a@b.com', password: 'password123' });

    const [, options] = global.fetch.mock.calls[0];
    expect(options.headers.Authorization).toBeUndefined();
  });

  it('normalizes backend error envelope into ApiError with message, code, details, and status', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({
        success: false,
        message: 'Validation failed',
        error: {
          code: 'VALIDATION_ERROR',
          details: [{ field: 'password', message: 'Password must be at least 8 characters' }],
        },
      }),
    });

    const client = createApiClient({ baseUrl: '/api' });

    await expect(client.post('/auth/register', {})).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      details: [{ field: 'password', message: 'Password must be at least 8 characters' }],
    });

    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({
        success: false,
        message: 'Duplicate event code',
        error: { code: 'DUPLICATE_EVENT_CODE' },
      }),
    });

    try {
      await client.post('/events', {});
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect(err.code).toBe('DUPLICATE_EVENT_CODE');
    }
  });

  it('invokes injectable onUnauthorized callback on HTTP 401 responses', async () => {
    const onUnauthorized = vi.fn();
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({
        success: false,
        message: 'Invalid or expired authentication token',
        error: { code: 'UNAUTHORIZED' },
      }),
    });

    const client = createApiClient({
      baseUrl: '/api',
      getToken: () => 'expired-token',
      onUnauthorized,
    });

    await expect(client.get('/bookings/me')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
    });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('normalizes fetch network failures into ApiError with code NETWORK_ERROR', async () => {
    global.fetch.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const client = createApiClient({ baseUrl: '/api' });

    await expect(client.get('/events')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'Network error: unable to reach the server',
    });
  });
});

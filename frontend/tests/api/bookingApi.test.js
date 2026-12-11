import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { bookTickets } from '../../src/api/bookingApi.js';
import { ApiError } from '../../src/api/apiClient.js';

describe('bookingApi', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('sends POST /events/:id/book with { tickets } and returns unwrapped booking data', async () => {
    const mockBooking = {
      _id: 'bkg-1',
      eventId: 'evt-1',
      tickets: 2,
      totalAmount: 3000,
      status: 'confirmed',
    };

    global.fetch.mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        message: 'Booking confirmed',
        data: mockBooking,
      }),
    });

    const result = await bookTickets('evt-1', 2);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/events\/evt-1\/book$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
      })
    );
    expect(result).toEqual(mockBooking);
  });

  it('throws ApiError when booking fails (e.g. insufficient seats or event started)', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      status: 409,
      json: async () => ({
        success: false,
        message: 'Not enough seats available',
        error: { code: 'INSUFFICIENT_SEATS' },
      }),
    });

    await expect(bookTickets('evt-1', 10)).rejects.toThrow(ApiError);
  });
});

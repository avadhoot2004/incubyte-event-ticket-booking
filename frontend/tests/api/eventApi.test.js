import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getEvents, searchEvents } from '../../src/api/eventApi.js';
import { ApiError } from '../../src/api/apiClient.js';

describe('eventApi', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe('getEvents', () => {
    it('sends GET /events and returns unwrapped event list', async () => {
      const mockEvents = [
        {
          _id: 'evt-1',
          eventCode: 'EVT-001',
          name: 'Sunburn Arena',
          venue: 'Goa',
          category: 'concert',
          dateTime: '2026-12-20T13:30:00.000Z',
          ticketPrice: 1500,
          seatsAvailable: 100,
        },
      ];

      global.fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          message: 'Events fetched successfully',
          data: mockEvents,
        }),
      });

      const result = await getEvents();

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/events$/),
        expect.objectContaining({
          method: 'GET',
        })
      );
      expect(result).toEqual(mockEvents);
    });

    it('throws ApiError when GET /events fails', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          success: false,
          message: 'Unauthorized',
          error: { code: 'UNAUTHORIZED' },
        }),
      });

      await expect(getEvents()).rejects.toThrow(ApiError);
    });
  });

  describe('searchEvents', () => {
    it('sends GET /events/search without query string when filters are empty', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: [],
        }),
      });

      const result = await searchEvents({});

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/events\/search$/),
        expect.objectContaining({ method: 'GET' })
      );
      expect(result).toEqual([]);
    });

    it('serializes non-empty filters into query parameters and omits empty/null/undefined values', async () => {
      const mockMatches = [
        {
          _id: 'evt-2',
          eventCode: 'EVT-002',
          name: 'Tech Conf',
          venue: 'Bengaluru',
          category: 'conference',
          dateTime: '2026-12-22T04:30:00.000Z',
          ticketPrice: 0,
          seatsAvailable: 50,
        },
      ];

      global.fetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          data: mockMatches,
        }),
      });

      const result = await searchEvents({
        name: 'Tech',
        venue: '  ',
        category: 'conference',
        startDate: '',
        endDate: undefined,
        minPrice: 0,
        maxPrice: null,
      });

      const [calledUrl] = global.fetch.mock.calls[0];
      const url = new URL(calledUrl, 'http://localhost');

      expect(url.pathname).toMatch(/\/events\/search$/);
      expect(url.searchParams.get('name')).toBe('Tech');
      expect(url.searchParams.get('category')).toBe('conference');
      expect(url.searchParams.get('minPrice')).toBe('0');
      expect(url.searchParams.has('venue')).toBe(false);
      expect(url.searchParams.has('startDate')).toBe(false);
      expect(url.searchParams.has('endDate')).toBe(false);
      expect(url.searchParams.has('maxPrice')).toBe(false);
      expect(result).toEqual(mockMatches);
    });
  });
});

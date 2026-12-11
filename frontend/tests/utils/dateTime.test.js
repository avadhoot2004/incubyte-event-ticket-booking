import { describe, it, expect } from 'vitest';
import { formatISTDateTime, hasEventStarted } from '../../src/utils/dateTime.js';

describe('dateTime utilities (IST Asia/Kolkata)', () => {
  describe('formatISTDateTime', () => {
    it('formats a UTC ISO timestamp in Asia/Kolkata (IST, UTC+05:30)', () => {
      // 2026-12-20T13:30:00.000Z === 20 Dec 2026, 07:00 PM IST
      const formatted = formatISTDateTime('2026-12-20T13:30:00.000Z');

      expect(formatted).toContain('20');
      expect(formatted).toContain('Dec');
      expect(formatted).toContain('2026');
      expect(formatted).toMatch(/7:00\s*pm|19:00/i);
      expect(formatted).toContain('IST');
    });

    it('handles date rollover across UTC midnight into next IST day', () => {
      // 2026-12-20T20:00:00.000Z === 21 Dec 2026, 01:30 AM IST
      const formatted = formatISTDateTime('2026-12-20T20:00:00.000Z');

      expect(formatted).toContain('21');
      expect(formatted).toContain('Dec');
      expect(formatted).toContain('2026');
      expect(formatted).toMatch(/1:30\s*am|01:30/i);
    });

    it('returns empty string for invalid or empty input', () => {
      expect(formatISTDateTime('')).toBe('');
      expect(formatISTDateTime(null)).toBe('');
      expect(formatISTDateTime('not-a-date')).toBe('');
    });
  });

  describe('hasEventStarted', () => {
    it('returns false when now < event.dateTime', () => {
      const eventDateTime = '2026-12-20T13:30:00.000Z';
      const now = new Date('2026-12-20T13:29:59.999Z');

      expect(hasEventStarted(eventDateTime, now)).toBe(false);
    });

    it('returns true when now === event.dateTime (now >= event.dateTime)', () => {
      const eventDateTime = '2026-12-20T13:30:00.000Z';
      const now = new Date('2026-12-20T13:30:00.000Z');

      expect(hasEventStarted(eventDateTime, now)).toBe(true);
    });

    it('returns true when now > event.dateTime', () => {
      const eventDateTime = '2026-12-20T13:30:00.000Z';
      const now = new Date('2026-12-20T14:00:00.000Z');

      expect(hasEventStarted(eventDateTime, now)).toBe(true);
    });

    it('returns false for invalid or missing event dateTime', () => {
      expect(hasEventStarted('', new Date('2026-12-20T14:00:00.000Z'))).toBe(false);
      expect(hasEventStarted(null, new Date('2026-12-20T14:00:00.000Z'))).toBe(false);
      expect(hasEventStarted('invalid-date', new Date('2026-12-20T14:00:00.000Z'))).toBe(false);
    });
  });
});

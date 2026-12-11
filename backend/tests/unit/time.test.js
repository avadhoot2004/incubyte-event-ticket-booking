import { describe, it, expect } from 'vitest';
import { hasEventStarted, toISTIsoString, APP_TIMEZONE } from '../../src/config/time.js';

describe('Module D — IST Timezone & Boundary Unit Tests', () => {
  it('uses Asia/Kolkata as APP_TIMEZONE', () => {
    expect(APP_TIMEZONE).toBe('Asia/Kolkata');
  });

  it('treats now >= event.dateTime as started (exact boundary)', () => {
    const eventTime = new Date('2026-12-25T18:00:00+05:30');
    const before = new Date('2026-12-25T17:59:59+05:30');
    const exact = new Date('2026-12-25T18:00:00+05:30');
    const after = new Date('2026-12-25T18:00:01+05:30');

    expect(hasEventStarted(eventTime, before)).toBe(false);
    expect(hasEventStarted(eventTime, exact)).toBe(true);
    expect(hasEventStarted(eventTime, after)).toBe(true);
  });

  it('formats instants into +05:30 IST ISO string', () => {
    const utcInstant = new Date('2026-12-25T12:30:00.000Z');
    expect(toISTIsoString(utcInstant)).toBe('2026-12-25T18:00:00.000+05:30');
  });
});

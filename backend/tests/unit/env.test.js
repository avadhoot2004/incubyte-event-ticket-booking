import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('dotenv', () => ({
  default: {
    config: vi.fn(),
  },
}));

describe('Module A/B — Environment & JWT Secret Validation', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('uses isolated test-only fallback when NODE_ENV === "test" and JWT_SECRET is unset', async () => {
    process.env.NODE_ENV = 'test';
    delete process.env.JWT_SECRET;

    const { assertJwtSecret } = await import('../../src/config/env.js');
    expect(assertJwtSecret()).toBe('test-jwt-secret-key');
  });

  it('throws clear error when JWT_SECRET is missing in production/development', async () => {
    process.env.NODE_ENV = 'production';
    delete process.env.JWT_SECRET;

    const { assertJwtSecret } = await import('../../src/config/env.js');
    expect(() => assertJwtSecret()).toThrow(/JWT_SECRET environment variable is required/i);
  });

  it('throws clear error without exposing secret when JWT_SECRET < 32 chars outside test', async () => {
    const weakSecret = 'too-short-secret-123';
    process.env.NODE_ENV = 'production';
    process.env.JWT_SECRET = weakSecret;

    const { assertJwtSecret } = await import('../../src/config/env.js');
    let caughtError;
    try {
      assertJwtSecret();
    } catch (err) {
      caughtError = err;
    }

    expect(caughtError).toBeInstanceOf(Error);
    expect(caughtError.message).toMatch(/at least 32 characters/i);
    expect(caughtError.message).not.toContain(weakSecret);
  });

  it('returns JWT_SECRET when >= 32 chars in production/development', async () => {
    const strongSecret = 'a-very-strong-jwt-secret-key-at-least-32-chars';
    process.env.NODE_ENV = 'development';
    process.env.JWT_SECRET = strongSecret;

    const { assertJwtSecret } = await import('../../src/config/env.js');
    expect(assertJwtSecret()).toBe(strongSecret);
  });
});

import { describe, it, expect, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { authenticate, requireRole } from '../../src/middleware/auth.js';
import { assertJwtSecret } from '../../src/config/env.js';
import { AuthError, ForbiddenError } from '../../src/utils/AppError.js';

describe('Module B — Auth & Role Middleware Unit Tests', () => {
  it('authenticate attaches req.user for a valid Bearer token', () => {
    const token = jwt.sign({ sub: 'user-1', role: 'user', email: 'u@example.com' }, assertJwtSecret());
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = vi.fn();

    authenticate(req, {}, next);

    expect(req.user).toEqual({ id: 'user-1', role: 'user', email: 'u@example.com' });
    expect(next).toHaveBeenCalledWith();
  });

  it('authenticate passes AuthError when Authorization header is missing', () => {
    const req = { headers: {} };
    const next = vi.fn();

    authenticate(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(AuthError);
  });

  it('requireRole allows matching role and blocks disallowed role with ForbiddenError', () => {
    const guard = requireRole('admin');

    const nextAdmin = vi.fn();
    guard({ user: { id: 'a1', role: 'admin' } }, {}, nextAdmin);
    expect(nextAdmin).toHaveBeenCalledWith();

    const nextUser = vi.fn();
    guard({ user: { id: 'u1', role: 'user' } }, {}, nextUser);
    expect(nextUser.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
  });
});

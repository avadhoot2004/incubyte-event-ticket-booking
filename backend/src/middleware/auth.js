import jwt from 'jsonwebtoken';
import { assertJwtSecret } from '../config/env.js';
import { AuthError, ForbiddenError } from '../utils/AppError.js';

export function authenticate(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthError('Authentication token is required'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AuthError('Authentication token is required'));
  }

  try {
    const payload = jwt.verify(token, assertJwtSecret());
    req.user = {
      id: payload.sub,
      role: payload.role,
      email: payload.email,
    };
    return next();
  } catch {
    return next(new AuthError('Invalid or expired authentication token'));
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AuthError('Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ForbiddenError('Insufficient permissions for this action'));
    }
    return next();
  };
}

import { describe, it, expect, vi } from 'vitest';
import { AppError, ValidationError, NotFoundError, ConflictError } from '../../src/utils/AppError.js';
import errorHandler from '../../src/middleware/errorHandler.js';

function createMockRes() {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('Module A — Centralized Error Handler & AppError', () => {
  it('formats ValidationError with 400 and VALIDATION_ERROR code', () => {
    const err = new ValidationError('Invalid input', [{ field: 'email', message: 'Required' }]);
    const res = createMockRes();

    errorHandler(err, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Invalid input',
      error: {
        code: 'VALIDATION_ERROR',
        details: [{ field: 'email', message: 'Required' }],
      },
    });
  });

  it('formats ConflictError with 409 and custom code', () => {
    const err = new ConflictError('Duplicate event code', 'DUPLICATE_EVENT_CODE');
    const res = createMockRes();

    errorHandler(err, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Duplicate event code',
      error: {
        code: 'DUPLICATE_EVENT_CODE',
      },
    });
  });

  it('formats unexpected errors with 500 INTERNAL_SERVER_ERROR without leaking stack', () => {
    const err = new Error('Database socket crashed');
    const res = createMockRes();

    errorHandler(err, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Internal server error',
      error: {
        code: 'INTERNAL_SERVER_ERROR',
      },
    });
  });

  it('supports NotFoundError and base AppError', () => {
    const err = new NotFoundError('Event not found');
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe('NOT_FOUND');
  });
});

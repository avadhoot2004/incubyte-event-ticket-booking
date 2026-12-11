import { AppError } from '../utils/AppError.js';

export default function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    const errorBody = { code: err.code };
    if (err.details !== undefined) {
      errorBody.details = err.details;
    }
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: errorBody,
    });
  }

  // Mongoose duplicate key error
  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0];
    const code =
      field === 'eventCode'
        ? 'DUPLICATE_EVENT_CODE'
        : field === 'email'
          ? 'EMAIL_ALREADY_EXISTS'
          : 'CONFLICT';
    const message =
      field === 'eventCode'
        ? 'Event code already exists'
        : field === 'email'
          ? 'Email already exists'
          : 'Duplicate resource';
    return res.status(409).json({
      success: false,
      message,
      error: { code },
    });
  }

  // Mongoose cast / validation error
  if (err?.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid identifier format',
      error: { code: 'VALIDATION_ERROR' },
    });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: err.message || 'Validation failed',
      error: { code: 'VALIDATION_ERROR' },
    });
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: { code: 'INTERNAL_SERVER_ERROR' },
  });
}

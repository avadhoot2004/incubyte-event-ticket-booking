import { NotFoundError } from '../utils/AppError.js';

export default function notFound(_req, _res, next) {
  next(new NotFoundError('Route not found', 'NOT_FOUND'));
}

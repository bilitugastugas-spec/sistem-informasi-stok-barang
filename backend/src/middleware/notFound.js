import { AppError } from '../utils/AppError.js';

/**
 * Forwards unmatched routes as a standardized 404 AppError.
 */
export function notFound(req, _res, next) {
  next(
    new AppError(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan`, {
      statusCode: 404,
      errorCode: 'NOT_FOUND',
    })
  );
}

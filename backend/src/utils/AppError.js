/**
 * Operational error class carrying HTTP status and machine-readable code.
 */
export class AppError extends Error {
  constructor(
    message,
    { statusCode = 500, errorCode = 'INTERNAL_ERROR', details = null } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

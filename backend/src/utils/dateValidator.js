import { AppError } from './AppError.js';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates YYYY-MM-DD calendar dates and returns trimmed string or empty string if absent.
 */
export function parseOptionalIsoDate(value, fieldName) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return '';
  }

  const trimmed = String(value).trim();
  if (!ISO_DATE_REGEX.test(trimmed)) {
    throw new AppError(`Parameter ${fieldName} harus berformat YYYY-MM-DD`, {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    throw new AppError(`Tanggal ${fieldName} tidak valid`, {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  return trimmed;
}

export function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

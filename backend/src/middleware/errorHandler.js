import { env } from '../config/env.js';
import { sendError } from '../utils/response.js';

const MYSQL_ERROR_MAP = {
  ER_DUP_ENTRY: {
    statusCode: 409,
    code: 'DUPLICATE_ENTRY',
    message: 'Data sudah terdaftar dan tidak boleh duplikat',
  },
  ER_NO_REFERENCED_ROW_2: {
    statusCode: 400,
    code: 'FOREIGN_KEY_NOT_FOUND',
    message: 'Referensi data terkait tidak ditemukan',
  },
  ER_ROW_IS_REFERENCED_2: {
    statusCode: 409,
    code: 'RESOURCE_IN_USE',
    message: 'Data tidak dapat dihapus karena masih digunakan oleh data lain',
  },
  ER_CHECK_CONSTRAINT_VIOLATED: {
    statusCode: 422,
    code: 'CHECK_CONSTRAINT_VIOLATED',
    message: 'Nilai data melanggar batasan integritas database',
  },
};

/**
 * Centralized Express error handler returning uniform API envelopes.
 */
export function errorHandler(err, _req, res, _next) {
  if (env.nodeEnv !== 'production') {
    console.error('[ErrorHandler]', err);
  }

  if (err?.isOperational) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      code: err.errorCode,
      details: err.details,
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Format JSON pada request body tidak valid',
      code: 'INVALID_JSON',
    });
  }

  const mappedMysqlError = err?.code ? MYSQL_ERROR_MAP[err.code] : null;
  if (mappedMysqlError) {
    return sendError(res, {
      statusCode: mappedMysqlError.statusCode,
      message: mappedMysqlError.message,
      code: mappedMysqlError.code,
    });
  }

  return sendError(res, {
    statusCode: 500,
    message: 'Terjadi kesalahan internal pada server',
    code: 'INTERNAL_ERROR',
    details: env.nodeEnv === 'development' ? err?.message ?? null : null,
  });
}

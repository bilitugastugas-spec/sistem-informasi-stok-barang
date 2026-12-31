/**
 * Sends a standardized success JSON envelope.
 */
export function sendSuccess(
  res,
  { statusCode = 200, message = 'Operasi berhasil', data = null, meta = null } = {}
) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
  });
}

/**
 * Sends a standardized error JSON envelope.
 */
export function sendError(
  res,
  {
    statusCode = 500,
    message = 'Terjadi kesalahan pada server',
    code = 'INTERNAL_ERROR',
    details = null,
  } = {}
) {
  return res.status(statusCode).json({
    success: false,
    message,
    error: {
      code,
      details,
    },
    meta: null,
  });
}

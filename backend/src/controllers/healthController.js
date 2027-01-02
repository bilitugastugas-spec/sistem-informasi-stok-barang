import { testDatabaseConnection } from '../config/database.js';
import { env } from '../config/env.js';
import { sendError, sendSuccess } from '../utils/response.js';

/**
 * Reports service availability and MySQL pool connectivity.
 */
export async function getHealth(_req, res) {
  try {
    await testDatabaseConnection();
    return sendSuccess(res, {
      statusCode: 200,
      message: 'StockPilot API sehat dan terhubung ke database',
      data: {
        status: 'UP',
        service: 'stockpilot-backend',
        database: 'connected',
        timestamp: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('[HealthCheck] Database connection failed:', err.code, err.message);
    return sendError(res, {
      statusCode: 503,
      message: 'Layanan berjalan namun database tidak terhubung',
      code: 'DATABASE_UNAVAILABLE',
      details: env.nodeEnv === 'development' ? err.message : null,
    });
  }
}

import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: env.db.connectionLimit,
  queueLimit: 0,
  decimalNumbers: true,
  ...(env.db.ssl
    ? {
        ssl: {
          minVersion: 'TLSv1.2',
          rejectUnauthorized: env.db.sslRejectUnauthorized,
        },
      }
    : {}),
});

/**
 * Verifies MySQL pool connectivity using a lightweight SELECT 1 query.
 * @returns {Promise<boolean>}
 */
export async function testDatabaseConnection() {
  const [rows] = await pool.execute('SELECT 1 AS ok');
  return Array.isArray(rows) && rows.length > 0;
}

/**
 * Executes a callback within an explicit MySQL transaction and always releases the connection.
 * @template T
 * @param {(connection: import('mysql2/promise').PoolConnection) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function withTransaction(fn) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await fn(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

/**
 * Gracefully closes all pooled MySQL connections.
 * @returns {Promise<void>}
 */
export async function closeDatabasePool() {
  await pool.end();
}

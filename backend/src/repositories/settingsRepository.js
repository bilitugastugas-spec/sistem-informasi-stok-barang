import { pool } from '../config/database.js';

export async function getAllSettings() {
  const [rows] = await pool.execute(
    `SELECT setting_key, setting_value
     FROM app_settings
     ORDER BY setting_key ASC`
  );
  return rows;
}

export async function upsertSettings(entries) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const [key, value] of entries) {
      await connection.execute(
        `INSERT INTO app_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [key, String(value)]
      );
    }
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

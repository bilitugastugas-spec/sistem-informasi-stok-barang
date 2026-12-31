import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initDatabase() {
  const sqlPath = path.resolve(__dirname, '../../database/demoData.sql');
  const sqlContent = await fs.readFile(sqlPath, 'utf8');

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    multipleStatements: true,
    ...(env.db.ssl
      ? { ssl: { rejectUnauthorized: env.db.sslRejectUnauthorized } }
      : {}),
  });

  try {
    await connection.query(sqlContent);
    console.log('[DB Init] Executed demoData.sql successfully.');
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('[DB Init] Failed to initialize database:', err.message);
  process.exitCode = 1;
});

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const requiredVars = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];
for (const key of requiredVars) {
  if (!process.env[key] || process.env[key].trim() === '') {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  port: parsePositiveInt(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  db: {
    host: process.env.DB_HOST.trim(),
    port: parsePositiveInt(process.env.DB_PORT, 3306),
    user: process.env.DB_USER.trim(),
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME.trim(),
    connectionLimit: parsePositiveInt(process.env.DB_CONNECTION_LIMIT, 10),
    ssl: String(process.env.DB_SSL || '').trim().toLowerCase() === 'true',
    sslRejectUnauthorized:
      String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true')
        .trim()
        .toLowerCase() !== 'false',
  },
};

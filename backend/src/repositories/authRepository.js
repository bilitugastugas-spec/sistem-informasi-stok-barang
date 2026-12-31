import { pool } from '../config/database.js';

const mapUserRow = (row, { includePasswordHash = false } = {}) => {
  if (!row) return null;
  const mapped = {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    role: row.user_role,
    avatarInitials: row.avatar_initials,
    isActive: Boolean(row.is_active),
  };
  if (includePasswordHash) {
    mapped.passwordHash = row.password_hash;
  }
  return mapped;
};

export async function findUserByEmail(email) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, password_hash, user_role, avatar_initials, is_active
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [email]
  );
  return mapUserRow(rows[0], { includePasswordHash: true });
}

export async function findUserById(id) {
  const [rows] = await pool.execute(
    `SELECT id, full_name, email, user_role, avatar_initials, is_active
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return mapUserRow(rows[0]);
}

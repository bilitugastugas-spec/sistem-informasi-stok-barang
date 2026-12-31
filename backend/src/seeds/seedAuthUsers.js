import bcrypt from 'bcryptjs';
import { closeDatabasePool, pool } from '../config/database.js';

const DEMO_USERS = [
  {
    id: 'USR-001',
    fullName: 'Alba Billy',
    email: 'admin@stockpilot.id',
    role: 'Admin',
    avatarInitials: 'AB',
  },
  {
    id: 'USR-002',
    fullName: 'Petugas Gudang',
    email: 'petugas@stockpilot.id',
    role: 'Petugas Gudang',
    avatarInitials: 'PG',
  },
  {
    id: 'USR-003',
    fullName: 'Nadia Putri',
    email: 'nadia@stockpilot.id',
    role: 'Petugas Gudang',
    avatarInitials: 'NP',
  },
];

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'demo123';

async function seedAuthUsers() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  for (const user of DEMO_USERS) {
    await pool.execute(
      `INSERT INTO users (id, full_name, email, password_hash, user_role, avatar_initials, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         full_name = VALUES(full_name),
         password_hash = VALUES(password_hash),
         user_role = VALUES(user_role),
         avatar_initials = VALUES(avatar_initials),
         is_active = 1`,
      [user.id, user.fullName, user.email, passwordHash, user.role, user.avatarInitials]
    );
  }

  console.log(`[Seed] Seeded ${DEMO_USERS.length} demo auth users successfully.`);
}

seedAuthUsers()
  .catch((err) => {
    console.error('[Seed] Failed to seed auth users:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabasePool();
  });

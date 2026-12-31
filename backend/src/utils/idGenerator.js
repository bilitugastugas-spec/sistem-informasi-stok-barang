import { pool } from '../config/database.js';

const TABLE_ALLOWLIST = {
  categories: 'categories',
  products: 'products',
  stock_transactions: 'stock_transactions',
};

/**
 * Generates the next sequential ID (e.g., KAT-04, BRG-009, TRX-1029)
 * using an allowlisted table name and parameterized LIKE filter.
 */
export async function generateNextId(
  { table, prefix, padLength = 3, minStart = 0 },
  executor = pool
) {
  const safeTable = TABLE_ALLOWLIST[table];
  if (!safeTable) {
    throw new Error(`Unsupported table for ID generation: ${table}`);
  }

  const [rows] = await executor.execute(
    `SELECT id FROM ${safeTable} WHERE id LIKE ?`,
    [`${prefix}-%`]
  );

  let maxNum = minStart;
  const prefixWithDash = `${prefix}-`;

  for (const row of rows) {
    if (typeof row.id === 'string' && row.id.startsWith(prefixWithDash)) {
      const numericPart = Number.parseInt(row.id.slice(prefixWithDash.length), 10);
      if (Number.isFinite(numericPart) && numericPart > maxNum) {
        maxNum = numericPart;
      }
    }
  }

  const nextNum = maxNum + 1;
  return `${prefix}-${String(nextNum).padStart(padLength, '0')}`;
}

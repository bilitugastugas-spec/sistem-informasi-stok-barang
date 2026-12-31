import { pool } from '../config/database.js';

const mapTransactionRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    item: row.item,
    code: row.code,
    qty: Number(row.qty),
    date: row.date,
    person: row.person,
    note: row.note ?? '',
  };
};

export function buildTransactionFilters({
  type = '',
  productId = '',
  startDate = '',
  endDate = '',
  search = '',
} = {}) {
  const conditions = [];
  const params = [];

  const trimmedType = type.trim();
  if (trimmedType && trimmedType !== 'Semua transaksi') {
    conditions.push('transaction_type = ?');
    params.push(trimmedType);
  }

  const trimmedProductId = productId.trim();
  if (trimmedProductId) {
    conditions.push('product_id = ?');
    params.push(trimmedProductId);
  }

  if (startDate) {
    conditions.push('transaction_date >= ?');
    params.push(startDate);
  }

  if (endDate) {
    conditions.push('transaction_date <= ?');
    params.push(endDate);
  }

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    const pattern = `%${trimmedSearch.toLowerCase()}%`;
    conditions.push(
      `(LOWER(id) LIKE ? OR LOWER(item_name) LIKE ? OR LOWER(product_id) LIKE ? OR LOWER(person_name) LIKE ? OR LOWER(COALESCE(note, '')) LIKE ?)`
    );
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  return { whereClause, params };
}

export async function findAll({
  type = '',
  productId = '',
  startDate = '',
  endDate = '',
  search = '',
  page = 1,
  limit = 20,
} = {}) {
  const { whereClause, params } = buildTransactionFilters({
    type,
    productId,
    startDate,
    endDate,
    search,
  });

  const [summaryRows] = await pool.execute(
    `SELECT
       COUNT(*) AS totalTransactions,
       COALESCE(SUM(qty), 0) AS totalUnits
     FROM stock_transactions
     ${whereClause}`,
    params
  );

  const totalItems = Number(summaryRows[0]?.totalTransactions ?? 0);
  const totalUnits = Number(summaryRows[0]?.totalUnits ?? 0);
  const offset = (page - 1) * limit;

  const [rows] = await pool.query(
    `SELECT
       id,
       transaction_type AS type,
       item_name AS item,
       product_id AS code,
       qty,
       DATE_FORMAT(transaction_date, '%Y-%m-%d') AS date,
       person_name AS person,
       note
     FROM stock_transactions
     ${whereClause}
     ORDER BY transaction_date DESC, id DESC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    summary: {
      totalTransactions: totalItems,
      totalUnits,
    },
    items: rows.map(mapTransactionRow),
    totalItems,
  };
}

export async function findById(id, executor = pool) {
  const [rows] = await executor.execute(
    `SELECT
       id,
       transaction_type AS type,
       item_name AS item,
       product_id AS code,
       qty,
       DATE_FORMAT(transaction_date, '%Y-%m-%d') AS date,
       person_name AS person,
       note
     FROM stock_transactions
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return mapTransactionRow(rows[0]);
}

export async function insert(
  { id, type, productId, itemName, qty, date, person, note, createdBy },
  connection
) {
  await connection.execute(
    `INSERT INTO stock_transactions
       (id, transaction_type, product_id, item_name, qty, transaction_date, person_name, note, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, type, productId, itemName, qty, date, person, note ?? null, createdBy ?? null]
  );
}

import { pool } from '../config/database.js';
import { buildTransactionFilters } from './transactionRepository.js';

export async function getReportGlobalStats() {
  const [[productStats], [txStats]] = await Promise.all([
    pool.execute(`SELECT COUNT(*) AS totalProducts FROM products`),
    pool.execute(
      `SELECT
         COALESCE(SUM(CASE WHEN transaction_type = 'Masuk' THEN qty ELSE 0 END), 0) AS totalInQty,
         COALESCE(SUM(CASE WHEN transaction_type = 'Keluar' THEN qty ELSE 0 END), 0) AS totalOutQty
       FROM stock_transactions`
    ),
  ]);

  return {
    totalProducts: Number(productStats[0]?.totalProducts ?? 0),
    totalInQty: Number(txStats[0]?.totalInQty ?? 0),
    totalOutQty: Number(txStats[0]?.totalOutQty ?? 0),
  };
}

export async function findTransactionsForReport({
  startDate = '',
  endDate = '',
  type = '',
  search = '',
} = {}) {
  const { whereClause, params } = buildTransactionFilters({
    type,
    startDate,
    endDate,
    search,
  });

  const [rows] = await pool.execute(
    `SELECT
       id,
       transaction_type AS type,
       product_id AS code,
       item_name AS item,
       qty,
       DATE_FORMAT(transaction_date, '%Y-%m-%d') AS date,
       person_name AS person,
       note
     FROM stock_transactions
     ${whereClause}
     ORDER BY transaction_date DESC, id DESC`,
    params
  );

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    code: row.code,
    item: row.item,
    qty: Number(row.qty),
    date: row.date,
    person: row.person,
    note: row.note ?? '',
  }));
}

import { pool } from '../config/database.js';

export async function getKpiStats() {
  const [rows] = await pool.execute(
    `SELECT
       COUNT(*) AS totalProducts,
       COALESCE(SUM(stock), 0) AS totalStockUnits,
       COALESCE(SUM(CASE WHEN stock <= min_stock THEN 1 ELSE 0 END), 0) AS lowStockCount,
       COALESCE(SUM(CASE WHEN stock > min_stock THEN 1 ELSE 0 END), 0) AS safeCount,
       COALESCE(SUM(stock * price), 0) AS totalInventoryValue
     FROM products`
  );
  return rows[0];
}

export async function getLatestTransactionDate() {
  const [rows] = await pool.execute(
    `SELECT DATE_FORMAT(MAX(transaction_date), '%Y-%m-%d') AS maxDate
     FROM stock_transactions`
  );
  return rows[0]?.maxDate || null;
}

export async function getStockFlowByDateRange(startDate, endDate) {
  const [rows] = await pool.execute(
    `SELECT
       DATE_FORMAT(transaction_date, '%Y-%m-%d') AS txDate,
       COALESCE(SUM(CASE WHEN transaction_type = 'Masuk' THEN qty ELSE 0 END), 0) AS masuk,
       COALESCE(SUM(CASE WHEN transaction_type = 'Keluar' THEN qty ELSE 0 END), 0) AS keluar
     FROM stock_transactions
     WHERE transaction_date BETWEEN ? AND ?
     GROUP BY transaction_date
     ORDER BY transaction_date ASC`,
    [startDate, endDate]
  );
  return rows;
}

export async function getLowStockItems(limit = 4) {
  const safeLimit = Number.parseInt(limit, 10) || 4;
  const [rows] = await pool.query(
    `SELECT id, name, unit, stock, min_stock AS minStock
     FROM products
     WHERE stock <= min_stock
     ORDER BY stock ASC, id ASC
     LIMIT ?`,
    [safeLimit]
  );
  return rows;
}

export async function getRecentTransactions(limit = 4) {
  const safeLimit = Number.parseInt(limit, 10) || 4;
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
     ORDER BY transaction_date DESC, id DESC
     LIMIT ?`,
    [safeLimit]
  );
  return rows;
}

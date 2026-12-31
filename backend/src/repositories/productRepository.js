import { pool } from '../config/database.js';

export const computeStockStatus = (stock, minStock) => {
  if (stock === 0) return 'Habis';
  if (stock <= minStock) return 'Menipis';
  return 'Aman';
};

const mapProductRow = (row) => {
  if (!row) return null;
  const stock = Number(row.stock);
  const minStock = Number(row.minStock);
  return {
    id: row.id,
    name: row.name,
    categoryId: row.categoryId,
    category: row.category,
    unit: row.unit,
    stock,
    minStock,
    price: Number(row.price),
    location: row.location,
    status: computeStockStatus(stock, minStock),
  };
};

export async function findAll({
  search = '',
  category = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) {
  const conditions = [];
  const params = [];

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    const pattern = `%${trimmedSearch.toLowerCase()}%`;
    conditions.push('(LOWER(p.name) LIKE ? OR LOWER(p.id) LIKE ?)');
    params.push(pattern, pattern);
  }

  const trimmedCategory = category.trim();
  if (trimmedCategory && trimmedCategory !== 'Semua kategori') {
    conditions.push('(p.category_id = ? OR LOWER(c.name) = LOWER(?))');
    params.push(trimmedCategory, trimmedCategory);
  }

  const trimmedStatus = status.trim();
  if (trimmedStatus === 'Habis') {
    conditions.push('p.stock = 0');
  } else if (trimmedStatus === 'Menipis') {
    conditions.push('p.stock > 0 AND p.stock <= p.min_stock');
  } else if (trimmedStatus === 'Aman') {
    conditions.push('p.stock > p.min_stock');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS totalItems
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     ${whereClause}`,
    params
  );

  const totalItems = Number(countRows[0]?.totalItems ?? 0);
  const offset = (page - 1) * limit;

  const [rows] = await pool.query(
    `SELECT
       p.id,
       p.name,
       p.category_id AS categoryId,
       c.name AS category,
       p.unit,
       p.stock,
       p.min_stock AS minStock,
       p.price,
       p.location
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY p.id ASC
     LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );

  return {
    items: rows.map(mapProductRow),
    totalItems,
  };
}

export async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT
       p.id,
       p.name,
       p.category_id AS categoryId,
       c.name AS category,
       p.unit,
       p.stock,
       p.min_stock AS minStock,
       p.price,
       p.location
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     WHERE p.id = ?
     LIMIT 1`,
    [id]
  );
  return mapProductRow(rows[0]);
}

export async function create({
  id,
  categoryId,
  name,
  unit,
  stock,
  minStock,
  price,
  location,
}) {
  await pool.execute(
    `INSERT INTO products (id, category_id, name, unit, stock, min_stock, price, location)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, categoryId, name, unit, stock, minStock, price, location]
  );
}

export async function updateById(
  id,
  { categoryId, name, unit, minStock, price, location }
) {
  await pool.execute(
    `UPDATE products
     SET category_id = ?, name = ?, unit = ?, min_stock = ?, price = ?, location = ?
     WHERE id = ?`,
    [categoryId, name, unit, minStock, price, location, id]
  );
}

export async function countTransactionsForProduct(id) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS txCount
     FROM stock_transactions
     WHERE product_id = ?`,
    [id]
  );
  return Number(rows[0]?.txCount ?? 0);
}

export async function deleteById(id) {
  await pool.execute(`DELETE FROM products WHERE id = ?`, [id]);
}

export async function findByIdForUpdate(id, connection) {
  const [rows] = await connection.execute(
    `SELECT id, name, stock, min_stock AS minStock, unit
     FROM products
     WHERE id = ?
     FOR UPDATE`,
    [id]
  );
  if (!rows[0]) return null;
  return {
    id: rows[0].id,
    name: rows[0].name,
    stock: Number(rows[0].stock),
    minStock: Number(rows[0].minStock),
    unit: rows[0].unit,
  };
}

export async function updateStockById(id, nextStock, connection) {
  await connection.execute(
    `UPDATE products
     SET stock = ?
     WHERE id = ?`,
    [nextStock, id]
  );
}

export async function getStockStatusCounts() {
  const [rows] = await pool.execute(
    `SELECT
       COALESCE(SUM(CASE WHEN stock > min_stock THEN 1 ELSE 0 END), 0) AS safeCount,
       COALESCE(SUM(CASE WHEN stock > 0 AND stock <= min_stock THEN 1 ELSE 0 END), 0) AS lowCount,
       COALESCE(SUM(CASE WHEN stock = 0 THEN 1 ELSE 0 END), 0) AS emptyCount
     FROM products`
  );
  return {
    safeCount: Number(rows[0]?.safeCount ?? 0),
    lowCount: Number(rows[0]?.lowCount ?? 0),
    emptyCount: Number(rows[0]?.emptyCount ?? 0),
  };
}

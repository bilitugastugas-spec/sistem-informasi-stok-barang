import { pool } from '../config/database.js';

const mapCategoryRow = (row) => {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    total: Number(row.total ?? 0),
  };
};

export async function findAll({ search = '' } = {}) {
  const trimmed = search.trim();
  const params = [];
  let whereClause = '';

  if (trimmed) {
    const pattern = `%${trimmed.toLowerCase()}%`;
    whereClause =
      'WHERE (LOWER(c.name) LIKE ? OR LOWER(c.id) LIKE ? OR LOWER(COALESCE(c.description, \'\')) LIKE ?)';
    params.push(pattern, pattern, pattern);
  }

  const [rows] = await pool.execute(
    `SELECT c.id, c.name, c.description, COUNT(p.id) AS total
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     ${whereClause}
     GROUP BY c.id, c.name, c.description
     ORDER BY c.id ASC`,
    params
  );

  return rows.map((row) => mapCategoryRow(row));
}

export async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT c.id, c.name, c.description, COUNT(p.id) AS total
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     WHERE c.id = ?
     GROUP BY c.id, c.name, c.description
     LIMIT 1`,
    [id]
  );
  return mapCategoryRow(rows[0]);
}

export async function findByName(name) {
  const [rows] = await pool.execute(
    `SELECT c.id, c.name, c.description, COUNT(p.id) AS total
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     WHERE LOWER(c.name) = LOWER(?)
     GROUP BY c.id, c.name, c.description
     LIMIT 1`,
    [name]
  );
  return mapCategoryRow(rows[0]);
}

export async function create({ id, name, description }) {
  await pool.execute(
    `INSERT INTO categories (id, name, description)
     VALUES (?, ?, ?)`,
    [id, name, description ?? null]
  );
}

export async function updateById(id, { name, description }) {
  await pool.execute(
    `UPDATE categories
     SET name = ?, description = ?
     WHERE id = ?`,
    [name, description ?? null, id]
  );
}

export async function countProductsInCategory(id) {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS productCount
     FROM products
     WHERE category_id = ?`,
    [id]
  );
  return Number(rows[0]?.productCount ?? 0);
}

export async function deleteById(id) {
  await pool.execute(`DELETE FROM categories WHERE id = ?`, [id]);
}

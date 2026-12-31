import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import app from '../src/app.js';
import { closeDatabasePool, pool } from '../src/config/database.js';

let server;
let baseUrl;
let adminToken;
let petugasToken;

const requestJson = async (path, options = {}) => {
  const res = await fetch(`${baseUrl}${path}`, options);
  const body = await res.json();
  return { status: res.status, headers: res.headers, body };
};

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });

  const adminLogin = await requestJson('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@stockpilot.id', password: 'demo123' }),
  });
  assert.equal(adminLogin.status, 200);
  adminToken = adminLogin.body.data.token;

  const petugasLogin = await requestJson('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'petugas@stockpilot.id', password: 'demo123' }),
  });
  assert.equal(petugasLogin.status, 200);
  petugasToken = petugasLogin.body.data.token;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await closeDatabasePool();
});

test('Health check and 404 envelope', async () => {
  const health = await requestJson('/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.success, true);
  assert.equal(health.body.data.database, 'connected');

  const notFound = await requestJson('/tidak-ada');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.success, false);
  assert.equal(notFound.body.error.code, 'NOT_FOUND');
});

test('Auth guards, profile, logout, and settings RBAC', async () => {
  const noAuth = await requestJson('/auth/me');
  assert.equal(noAuth.status, 401);

  const invalidLogin = await requestJson('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@stockpilot.id', password: 'wrong' }),
  });
  assert.equal(invalidLogin.status, 401);

  const me = await requestJson('/auth/me', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(me.status, 200);
  assert.equal(me.body.data.role, 'Admin');

  const forbiddenSettings = await requestJson('/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${petugasToken}`,
    },
    body: JSON.stringify({ workspace_name: 'Blocked' }),
  });
  assert.equal(forbiddenSettings.status, 403);

  const settings = await requestJson('/settings', {
    headers: { Authorization: `Bearer ${petugasToken}` },
  });
  assert.equal(settings.status, 200);
  assert.equal(settings.body.data.workspace_name, 'Gudang Utama');

  const logout = await requestJson('/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(logout.status, 200);
});

test('Dashboard summary matches demoData seed KPIs', async () => {
  const res = await requestJson('/dashboard/summary', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.kpi, {
    totalProducts: 8,
    totalStockUnits: 179,
    lowStockCount: 3,
    totalInventoryValue: 8578000,
    stockHealthPercentage: 63,
  });
  assert.equal(res.body.data.stockFlow.length, 7);
  assert.equal(res.body.data.lowStockItems.length, 3);
  assert.equal(res.body.data.recentTransactions.length, 4);
});

test('Categories and Products CRUD, filters, and FK protection', async () => {
  const adminHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  const catInUse = await requestJson('/categories/KAT-01', {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(catInUse.status, 409);

  const createdCat = await requestJson('/categories', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({ name: 'E2E Kategori', description: 'Sementara' }),
  });
  assert.equal(createdCat.status, 201);
  const catId = createdCat.body.data.id;

  const createdProd = await requestJson('/products', {
    method: 'POST',
    headers: adminHeaders,
    body: JSON.stringify({
      name: 'Produk E2E',
      categoryId: catId,
      unit: 'Pcs',
      stock: 10,
      minStock: 4,
      price: 15000,
      location: 'Rak Z-01',
    }),
  });
  assert.equal(createdProd.status, 201);
  const prodId = createdProd.body.data.id;
  assert.equal(createdProd.body.data.status, 'Aman');

  const searchRes = await requestJson('/products?search=kertas', {
    headers: { Authorization: `Bearer ${petugasToken}` },
  });
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.data[0].id, 'BRG-001');

  const prodInUse = await requestJson('/products/BRG-001', {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(prodInUse.status, 409);

  const delProd = await requestJson(`/products/${prodId}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(delProd.status, 200);

  const delCat = await requestJson(`/categories/${catId}`, {
    method: 'DELETE',
    headers: adminHeaders,
  });
  assert.equal(delCat.status, 200);
});

test('Transactions atomic stock mutation, concurrency lock, monitoring, and CSV export', async () => {
  const petugasHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${petugasToken}`,
  };

  const emptyReject = await requestJson('/transactions', {
    method: 'POST',
    headers: petugasHeaders,
    body: JSON.stringify({ type: 'Keluar', code: 'BRG-008', qty: 1 }),
  });
  assert.equal(emptyReject.status, 422);
  assert.equal(emptyReject.body.error.code, 'INSUFFICIENT_STOCK');

  const [r1, r2] = await Promise.all([
    requestJson('/transactions', {
      method: 'POST',
      headers: petugasHeaders,
      body: JSON.stringify({
        type: 'Keluar',
        code: 'BRG-005',
        qty: 4,
        date: '2026-10-17',
        note: 'E2E race 1',
      }),
    }),
    requestJson('/transactions', {
      method: 'POST',
      headers: petugasHeaders,
      body: JSON.stringify({
        type: 'Keluar',
        code: 'BRG-005',
        qty: 4,
        date: '2026-10-17',
        note: 'E2E race 2',
      }),
    }),
  ]);
  const statuses = [r1.status, r2.status].sort();
  assert.deepEqual(statuses, [201, 422]);

  const winner = r1.status === 201 ? r1 : r2;
  const createdTrxId = winner.body.data.transaction.id;

  const monitoring = await requestJson('/monitoring/stock?status=Menipis', {
    headers: { Authorization: `Bearer ${petugasToken}` },
  });
  assert.equal(monitoring.status, 200);
  assert.equal(monitoring.body.data.summary.emptyCount, 1);

  const report = await requestJson('/reports/transactions?type=Masuk', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(report.status, 200);
  assert.equal(report.body.data.summary.filteredCount, 3);

  const csvRes = await fetch(`${baseUrl}/reports/transactions/export?type=Masuk`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(csvRes.status, 200);
  assert.match(csvRes.headers.get('content-type'), /^text\/csv/);
  const buf = Buffer.from(await csvRes.arrayBuffer());
  assert.equal(buf.subarray(0, 3).toString('hex'), 'efbbbf');

  // Restore BRG-005 seed state after test
  await pool.execute('DELETE FROM stock_transactions WHERE id = ?', [createdTrxId]);
  await pool.execute('UPDATE products SET stock = 5 WHERE id = ?', ['BRG-005']);
});

import * as productService from '../services/productService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await productService.listProducts({
    search: req.query.search,
    category: req.query.category,
    status: req.query.status,
    page: req.query.page,
    limit: req.query.limit,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar barang berhasil diambil',
    data: items,
    meta,
  });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await productService.getProductById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail barang berhasil diambil',
    data: product,
  });
});

export const createProduct = asyncHandler(async (req, res) => {
  const created = await productService.createProduct(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Data barang berhasil ditambahkan',
    data: created,
  });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const updated = await productService.updateProduct(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data barang berhasil diperbarui',
    data: updated,
  });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const deleted = await productService.deleteProduct(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data barang berhasil dihapus',
    data: deleted,
  });
});

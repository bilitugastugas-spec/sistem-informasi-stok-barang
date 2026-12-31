import * as categoryService from '../services/categoryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getCategories = asyncHandler(async (req, res) => {
  const { items, meta } = await categoryService.listCategories({
    search: req.query.search,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar kategori berhasil diambil',
    data: items,
    meta,
  });
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.getCategoryById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail kategori berhasil diambil',
    data: category,
  });
});

export const createCategory = asyncHandler(async (req, res) => {
  const created = await categoryService.createCategory(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Kategori berhasil ditambahkan',
    data: created,
  });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const updated = await categoryService.updateCategory(req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kategori berhasil diperbarui',
    data: updated,
  });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const deleted = await categoryService.deleteCategory(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kategori berhasil dihapus',
    data: deleted,
  });
});

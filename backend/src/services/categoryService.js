import * as categoryRepository from '../repositories/categoryRepository.js';
import { AppError } from '../utils/AppError.js';
import { generateNextId } from '../utils/idGenerator.js';

export async function listCategories({ search = '' } = {}) {
  const items = await categoryRepository.findAll({ search });
  return {
    items,
    meta: {
      totalItems: items.length,
    },
  };
}

export async function getCategoryById(id) {
  const category = await categoryRepository.findById(id);
  if (!category) {
    throw new AppError(`Kategori dengan ID '${id}' tidak ditemukan`, {
      statusCode: 404,
      errorCode: 'CATEGORY_NOT_FOUND',
    });
  }
  return category;
}

export async function createCategory({ name, description } = {}) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const trimmedDescription =
    typeof description === 'string' ? description.trim() : '';

  if (!trimmedName) {
    throw new AppError('Nama kategori wajib diisi', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const existing = await categoryRepository.findByName(trimmedName);
  if (existing) {
    throw new AppError(`Kategori '${trimmedName}' sudah terdaftar`, {
      statusCode: 409,
      errorCode: 'DUPLICATE_ENTRY',
    });
  }

  const id = await generateNextId({
    table: 'categories',
    prefix: 'KAT',
    padLength: 2,
    minStart: 0,
  });

  await categoryRepository.create({
    id,
    name: trimmedName,
    description: trimmedDescription || null,
  });

  return getCategoryById(id);
}

export async function updateCategory(id, { name, description } = {}) {
  const current = await getCategoryById(id);

  const trimmedName =
    name !== undefined
      ? typeof name === 'string'
        ? name.trim()
        : ''
      : current.name;

  if (!trimmedName) {
    throw new AppError('Nama kategori tidak boleh kosong', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const existingByName = await categoryRepository.findByName(trimmedName);
  if (existingByName && existingByName.id !== id) {
    throw new AppError(`Kategori '${trimmedName}' sudah digunakan`, {
      statusCode: 409,
      errorCode: 'DUPLICATE_ENTRY',
    });
  }

  const nextDescription =
    description !== undefined
      ? typeof description === 'string'
        ? description.trim()
        : ''
      : current.description;

  await categoryRepository.updateById(id, {
    name: trimmedName,
    description: nextDescription || null,
  });

  return getCategoryById(id);
}

export async function deleteCategory(id) {
  await getCategoryById(id);

  const productCount = await categoryRepository.countProductsInCategory(id);
  if (productCount > 0) {
    throw new AppError(
      'Kategori tidak dapat dihapus karena masih digunakan oleh data barang',
      {
        statusCode: 409,
        errorCode: 'CATEGORY_IN_USE',
      }
    );
  }

  await categoryRepository.deleteById(id);
  return { id };
}

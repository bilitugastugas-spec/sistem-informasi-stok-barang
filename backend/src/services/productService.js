import * as categoryRepository from '../repositories/categoryRepository.js';
import * as productRepository from '../repositories/productRepository.js';
import { AppError } from '../utils/AppError.js';
import { generateNextId } from '../utils/idGenerator.js';

const VALID_STATUS_FILTERS = new Set(['', 'Semua status', 'Aman', 'Menipis', 'Habis']);

const resolveCategory = async ({ categoryId, category }) => {
  if (typeof categoryId === 'string' && categoryId.trim()) {
    const foundById = await categoryRepository.findById(categoryId.trim());
    if (!foundById) {
      throw new AppError(`Kategori dengan ID '${categoryId}' tidak ditemukan`, {
        statusCode: 400,
        errorCode: 'CATEGORY_NOT_FOUND',
      });
    }
    return foundById;
  }

  if (typeof category === 'string' && category.trim()) {
    const foundByName = await categoryRepository.findByName(category.trim());
    if (!foundByName) {
      throw new AppError(`Kategori '${category}' tidak ditemukan`, {
        statusCode: 400,
        errorCode: 'CATEGORY_NOT_FOUND',
      });
    }
    return foundByName;
  }

  return null;
};

const parseNonNegativeInt = (value, fieldName, fallback = undefined) => {
  if (value === undefined && fallback !== undefined) return fallback;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 0) {
    throw new AppError(`${fieldName} harus berupa bilangan bulat minimal 0`, {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }
  return num;
};

const parseNonNegativeNumber = (value, fieldName, fallback = undefined) => {
  if (value === undefined && fallback !== undefined) return fallback;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw new AppError(`${fieldName} harus berupa angka minimal 0`, {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }
  return num;
};

export async function listProducts({
  search = '',
  category = '',
  status = '',
  page = 1,
  limit = 20,
} = {}) {
  const parsedPage = Number(page);
  const parsedLimit = Number(limit);

  if (!Number.isInteger(parsedPage) || parsedPage < 1) {
    throw new AppError('Parameter page harus bilangan bulat minimal 1', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
    throw new AppError('Parameter limit harus bilangan bulat antara 1 dan 100', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const normalizedStatus = typeof status === 'string' ? status.trim() : '';
  if (!VALID_STATUS_FILTERS.has(normalizedStatus)) {
    throw new AppError('Filter status harus Aman, Menipis, atau Habis', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const { items, totalItems } = await productRepository.findAll({
    search: typeof search === 'string' ? search : '',
    category: typeof category === 'string' ? category : '',
    status: normalizedStatus === 'Semua status' ? '' : normalizedStatus,
    page: parsedPage,
    limit: parsedLimit,
  });

  const totalPages = Math.max(1, Math.ceil(totalItems / parsedLimit));

  return {
    items,
    meta: {
      page: parsedPage,
      limit: parsedLimit,
      totalItems,
      totalPages,
    },
  };
}

export async function getProductById(id) {
  const product = await productRepository.findById(id);
  if (!product) {
    throw new AppError(`Barang dengan ID '${id}' tidak ditemukan`, {
      statusCode: 404,
      errorCode: 'PRODUCT_NOT_FOUND',
    });
  }
  return product;
}

export async function createProduct(payload = {}) {
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const unit = typeof payload.unit === 'string' ? payload.unit.trim() : '';
  const location =
    typeof payload.location === 'string' ? payload.location.trim() : '';

  if (!name || !unit || !location) {
    throw new AppError('Nama barang, satuan, dan lokasi rak wajib diisi', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const resolvedCategory = await resolveCategory({
    categoryId: payload.categoryId,
    category: payload.category,
  });
  if (!resolvedCategory) {
    throw new AppError('Kategori barang (categoryId atau category) wajib diisi', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const stock = parseNonNegativeInt(payload.stock, 'stock', 0);
  const minStock = parseNonNegativeInt(payload.minStock, 'minStock', 0);
  const price = parseNonNegativeNumber(payload.price, 'price', 0);

  const id = await generateNextId({
    table: 'products',
    prefix: 'BRG',
    padLength: 3,
    minStart: 0,
  });

  await productRepository.create({
    id,
    categoryId: resolvedCategory.id,
    name,
    unit,
    stock,
    minStock,
    price,
    location,
  });

  return getProductById(id);
}

export async function updateProduct(id, payload = {}) {
  const current = await getProductById(id);

  const name =
    payload.name !== undefined
      ? typeof payload.name === 'string'
        ? payload.name.trim()
        : ''
      : current.name;

  const unit =
    payload.unit !== undefined
      ? typeof payload.unit === 'string'
        ? payload.unit.trim()
        : ''
      : current.unit;

  const location =
    payload.location !== undefined
      ? typeof payload.location === 'string'
        ? payload.location.trim()
        : ''
      : current.location;

  if (!name || !unit || !location) {
    throw new AppError('Nama barang, satuan, dan lokasi rak tidak boleh kosong', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  let nextCategoryId = current.categoryId;
  if (payload.categoryId !== undefined || payload.category !== undefined) {
    const resolved = await resolveCategory({
      categoryId: payload.categoryId,
      category: payload.category,
    });
    if (!resolved) {
      throw new AppError('Kategori barang tidak valid', {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
      });
    }
    nextCategoryId = resolved.id;
  }

  const minStock = parseNonNegativeInt(
    payload.minStock,
    'minStock',
    current.minStock
  );
  const price = parseNonNegativeNumber(payload.price, 'price', current.price);

  await productRepository.updateById(id, {
    categoryId: nextCategoryId,
    name,
    unit,
    minStock,
    price,
    location,
  });

  return getProductById(id);
}

export async function deleteProduct(id) {
  await getProductById(id);

  const txCount = await productRepository.countTransactionsForProduct(id);
  if (txCount > 0) {
    throw new AppError(
      'Data barang tidak dapat dihapus karena sudah memiliki riwayat transaksi',
      {
        statusCode: 409,
        errorCode: 'PRODUCT_IN_USE',
      }
    );
  }

  await productRepository.deleteById(id);
  return { id };
}

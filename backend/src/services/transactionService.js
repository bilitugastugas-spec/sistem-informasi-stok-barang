import { withTransaction } from '../config/database.js';
import * as productRepository from '../repositories/productRepository.js';
import * as transactionRepository from '../repositories/transactionRepository.js';
import { AppError } from '../utils/AppError.js';
import { getTodayIsoDate, parseOptionalIsoDate } from '../utils/dateValidator.js';
import { generateNextId } from '../utils/idGenerator.js';

const VALID_TYPE_FILTERS = new Set(['', 'Semua transaksi', 'Masuk', 'Keluar']);
const VALID_TRANSACTION_TYPES = new Set(['Masuk', 'Keluar']);

export async function listTransactions({
  type = '',
  productId = '',
  startDate = '',
  endDate = '',
  search = '',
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

  const normalizedType = typeof type === 'string' ? type.trim() : '';
  if (!VALID_TYPE_FILTERS.has(normalizedType)) {
    throw new AppError('Parameter type harus Masuk atau Keluar', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const validStartDate = parseOptionalIsoDate(startDate, 'startDate');
  const validEndDate = parseOptionalIsoDate(endDate, 'endDate');

  const { summary, items, totalItems } = await transactionRepository.findAll({
    type: normalizedType === 'Semua transaksi' ? '' : normalizedType,
    productId: typeof productId === 'string' ? productId : '',
    startDate: validStartDate,
    endDate: validEndDate,
    search: typeof search === 'string' ? search : '',
    page: parsedPage,
    limit: parsedLimit,
  });

  const totalPages = Math.max(1, Math.ceil(totalItems / parsedLimit));

  return {
    data: {
      summary,
      items,
    },
    meta: {
      page: parsedPage,
      limit: parsedLimit,
      totalItems,
      totalPages,
    },
  };
}

export async function getTransactionById(id) {
  const transaction = await transactionRepository.findById(id);
  if (!transaction) {
    throw new AppError(`Transaksi dengan ID '${id}' tidak ditemukan`, {
      statusCode: 404,
      errorCode: 'TRANSACTION_NOT_FOUND',
    });
  }
  return transaction;
}

export async function createTransaction(payload = {}, actorUser = {}) {
  const type = typeof payload.type === 'string' ? payload.type.trim() : '';
  if (!VALID_TRANSACTION_TYPES.has(type)) {
    throw new AppError('Jenis transaksi harus Masuk atau Keluar', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const productCode =
    typeof payload.code === 'string' && payload.code.trim()
      ? payload.code.trim()
      : typeof payload.productId === 'string' && payload.productId.trim()
        ? payload.productId.trim()
        : '';

  if (!productCode) {
    throw new AppError('Kode barang (code) wajib diisi', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const qty = Number(payload.qty);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new AppError('Jumlah transaksi (qty) harus bilangan bulat minimal 1', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const transactionDate =
    parseOptionalIsoDate(payload.date, 'date') || getTodayIsoDate();

  const person =
    typeof payload.person === 'string' && payload.person.trim()
      ? payload.person.trim()
      : actorUser.fullName || 'Petugas Gudang';

  const note =
    typeof payload.note === 'string' && payload.note.trim()
      ? payload.note.trim()
      : null;

  return withTransaction(async (connection) => {
    const lockedProduct = await productRepository.findByIdForUpdate(
      productCode,
      connection
    );

    if (!lockedProduct) {
      throw new AppError(`Barang dengan kode '${productCode}' tidak ditemukan`, {
        statusCode: 404,
        errorCode: 'PRODUCT_NOT_FOUND',
      });
    }

    if (type === 'Keluar' && lockedProduct.stock < qty) {
      throw new AppError('Stok tidak mencukupi untuk transaksi ini.', {
        statusCode: 422,
        errorCode: 'INSUFFICIENT_STOCK',
        details: {
          productId: lockedProduct.id,
          availableStock: lockedProduct.stock,
          requestedQty: qty,
        },
      });
    }

    const nextStock =
      type === 'Masuk' ? lockedProduct.stock + qty : lockedProduct.stock - qty;

    await productRepository.updateStockById(
      lockedProduct.id,
      nextStock,
      connection
    );

    const newTransactionId = await generateNextId(
      {
        table: 'stock_transactions',
        prefix: 'TRX',
        padLength: 4,
        minStart: 1023,
      },
      connection
    );

    await transactionRepository.insert(
      {
        id: newTransactionId,
        type,
        productId: lockedProduct.id,
        itemName: lockedProduct.name,
        qty,
        date: transactionDate,
        person,
        note,
        createdBy: actorUser.id || null,
      },
      connection
    );

    const transaction = await transactionRepository.findById(
      newTransactionId,
      connection
    );

    return {
      transaction,
      updatedProduct: {
        id: lockedProduct.id,
        stock: nextStock,
        status: productRepository.computeStockStatus(
          nextStock,
          lockedProduct.minStock
        ),
      },
    };
  });
}

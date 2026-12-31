import * as productRepository from '../repositories/productRepository.js';
import * as settingsService from './settingsService.js';
import { AppError } from '../utils/AppError.js';

const VALID_STATUS_FILTERS = new Set(['', 'Semua status', 'Aman', 'Menipis', 'Habis']);

const buildRecommendation = ({ status, stock, minStock, unit, multiplier }) => {
  if (status === 'Aman') {
    return 'Tidak perlu tindakan';
  }
  if (status === 'Habis') {
    return 'Lakukan pengadaan segera';
  }
  const suggestedAdd = Math.max(0, minStock * multiplier - stock);
  return `Pertimbangkan tambah ${suggestedAdd} ${unit.toLowerCase()}`;
};

export async function getStockMonitoring({ status = '', search = '' } = {}) {
  const normalizedStatus = typeof status === 'string' ? status.trim() : '';
  if (!VALID_STATUS_FILTERS.has(normalizedStatus)) {
    throw new AppError(
      'Filter status harus Semua status, Aman, Menipis, atau Habis',
      {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
      }
    );
  }

  const [summary, settings, productResult] = await Promise.all([
    productRepository.getStockStatusCounts(),
    settingsService.getSettings(),
    productRepository.findAll({
      search: typeof search === 'string' ? search : '',
      status: normalizedStatus === 'Semua status' ? '' : normalizedStatus,
      page: 1,
      limit: 1000,
    }),
  ]);

  const parsedMultiplier = Number.parseInt(
    settings.restock_target_multiplier,
    10
  );
  const multiplier =
    Number.isInteger(parsedMultiplier) && parsedMultiplier >= 1
      ? parsedMultiplier
      : 2;

  const items = productResult.items.map((product) => ({
    id: product.id,
    name: product.name,
    location: product.location,
    unit: product.unit,
    stock: product.stock,
    minStock: product.minStock,
    status: product.status,
    recommendation: buildRecommendation({
      status: product.status,
      stock: product.stock,
      minStock: product.minStock,
      unit: product.unit,
      multiplier,
    }),
  }));

  return {
    data: {
      summary,
      items,
    },
    meta: {
      totalItems: items.length,
    },
  };
}

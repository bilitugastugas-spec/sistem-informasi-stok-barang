import * as reportRepository from '../repositories/reportRepository.js';
import { AppError } from '../utils/AppError.js';
import { buildCsvDocument } from '../utils/csvExporter.js';
import { parseOptionalIsoDate } from '../utils/dateValidator.js';

const VALID_TYPE_FILTERS = new Set(['', 'Semua transaksi', 'Masuk', 'Keluar']);

const CSV_HEADERS = [
  'ID Transaksi',
  'Jenis',
  'Kode Barang',
  'Nama Barang',
  'Jumlah',
  'Tanggal',
  'Petugas',
  'Catatan',
];

export async function getTransactionReport({
  startDate = '',
  endDate = '',
  type = '',
  search = '',
} = {}) {
  const normalizedType = typeof type === 'string' ? type.trim() : '';
  if (!VALID_TYPE_FILTERS.has(normalizedType)) {
    throw new AppError(
      'Parameter type harus Semua transaksi, Masuk, atau Keluar',
      {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
      }
    );
  }

  const validStartDate = parseOptionalIsoDate(startDate, 'startDate');
  const validEndDate = parseOptionalIsoDate(endDate, 'endDate');

  if (validStartDate && validEndDate && validStartDate > validEndDate) {
    throw new AppError('startDate tidak boleh lebih besar dari endDate', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const [globalStats, items] = await Promise.all([
    reportRepository.getReportGlobalStats(),
    reportRepository.findTransactionsForReport({
      startDate: validStartDate,
      endDate: validEndDate,
      type: normalizedType === 'Semua transaksi' ? '' : normalizedType,
      search: typeof search === 'string' ? search : '',
    }),
  ]);

  return {
    summary: {
      totalProducts: globalStats.totalProducts,
      totalInQty: globalStats.totalInQty,
      totalOutQty: globalStats.totalOutQty,
      filteredCount: items.length,
    },
    items,
  };
}

export async function exportTransactionsCsv(filters = {}) {
  const { items } = await getTransactionReport(filters);
  const rows = items.map((tx) => [
    tx.id,
    tx.type,
    tx.code,
    tx.item,
    tx.qty,
    tx.date,
    tx.person,
    tx.note,
  ]);

  return {
    filename: 'laporan-transaksi-stockpilot.csv',
    csvContent: buildCsvDocument(CSV_HEADERS, rows),
  };
}

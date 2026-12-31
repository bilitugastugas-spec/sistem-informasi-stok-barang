import * as transactionService from '../services/transactionService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getTransactions = asyncHandler(async (req, res) => {
  const { data, meta } = await transactionService.listTransactions({
    type: req.query.type,
    productId: req.query.productId || req.query.code,
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    search: req.query.search,
    page: req.query.page,
    limit: req.query.limit,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Riwayat transaksi berhasil diambil',
    data,
    meta,
  });
});

export const getTransaction = asyncHandler(async (req, res) => {
  const transaction = await transactionService.getTransactionById(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail transaksi berhasil diambil',
    data: transaction,
  });
});

export const createTransaction = asyncHandler(async (req, res) => {
  const result = await transactionService.createTransaction(req.body, req.user);
  const label = result.transaction.type === 'Masuk' ? 'masuk' : 'keluar';
  return sendSuccess(res, {
    statusCode: 201,
    message: `Transaksi barang ${label} berhasil dicatat`,
    data: result,
  });
});

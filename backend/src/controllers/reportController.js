import * as reportService from '../services/reportService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getTransactionReport = asyncHandler(async (req, res) => {
  const report = await reportService.getTransactionReport({
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    type: req.query.type,
    search: req.query.search,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Laporan transaksi berhasil diambil',
    data: report,
  });
});

export const exportTransactionsCsv = asyncHandler(async (req, res) => {
  const { filename, csvContent } = await reportService.exportTransactionsCsv({
    startDate: req.query.startDate,
    endDate: req.query.endDate,
    type: req.query.type,
    search: req.query.search,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  return res.status(200).send(csvContent);
});

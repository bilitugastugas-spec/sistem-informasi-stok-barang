import * as monitoringService from '../services/monitoringService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getStockMonitoring = asyncHandler(async (req, res) => {
  const { data, meta } = await monitoringService.getStockMonitoring({
    status: req.query.status,
    search: req.query.search,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data monitoring stok berhasil diambil',
    data,
    meta,
  });
});

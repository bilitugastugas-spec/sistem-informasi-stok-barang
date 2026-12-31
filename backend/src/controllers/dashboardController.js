import * as dashboardService from '../services/dashboardService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getSummary = asyncHandler(async (req, res) => {
  const { summary, meta } = await dashboardService.getDashboardSummary(req.query.days);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Ringkasan dashboard berhasil diambil',
    data: summary,
    meta,
  });
});

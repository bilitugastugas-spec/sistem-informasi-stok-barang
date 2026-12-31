import * as settingsService from '../services/settingsService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await settingsService.getSettings();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Konfigurasi workspace berhasil diambil',
    data: settings,
  });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const updated = await settingsService.updateSettings(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Konfigurasi workspace berhasil diperbarui',
    data: updated,
  });
});

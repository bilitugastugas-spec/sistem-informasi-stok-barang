import * as settingsRepository from '../repositories/settingsRepository.js';
import { AppError } from '../utils/AppError.js';

const ALLOWED_SETTING_KEYS = new Set([
  'workspace_name',
  'workspace_subtitle',
  'default_currency',
  'restock_target_multiplier',
]);

const toSettingsMap = (rows) =>
  rows.reduce((acc, row) => {
    acc[row.setting_key] = row.setting_value;
    return acc;
  }, {});

export async function getSettings() {
  const rows = await settingsRepository.getAllSettings();
  return toSettingsMap(rows);
}

export async function updateSettings(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError('Payload pengaturan harus berupa objek JSON', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const entries = Object.entries(payload);
  if (entries.length === 0) {
    throw new AppError('Minimal satu field pengaturan harus dikirimkan', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const sanitizedEntries = [];
  for (const [key, value] of entries) {
    if (!ALLOWED_SETTING_KEYS.has(key)) {
      throw new AppError(`Kunci pengaturan '${key}' tidak diizinkan`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
      });
    }

    const stringValue = String(value ?? '').trim();
    if (!stringValue) {
      throw new AppError(`Nilai untuk '${key}' tidak boleh kosong`, {
        statusCode: 422,
        errorCode: 'VALIDATION_ERROR',
      });
    }

    if (key === 'restock_target_multiplier') {
      const multiplier = Number(stringValue);
      if (!Number.isInteger(multiplier) || multiplier < 1) {
        throw new AppError(
          'restock_target_multiplier harus berupa bilangan bulat minimal 1',
          {
            statusCode: 422,
            errorCode: 'VALIDATION_ERROR',
          }
        );
      }
    }

    sanitizedEntries.push([key, stringValue]);
  }

  await settingsRepository.upsertSettings(sanitizedEntries);
  return getSettings();
}

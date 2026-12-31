import * as dashboardRepository from '../repositories/dashboardRepository.js';
import { AppError } from '../utils/AppError.js';

const INDONESIAN_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

const formatIsoDateUTC = (date) => date.toISOString().slice(0, 10);

const buildDateWindow = (anchorIsoDate, days) => {
  const anchor = new Date(`${anchorIsoDate}T00:00:00.000Z`);
  const result = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const current = new Date(anchor);
    current.setUTCDate(anchor.getUTCDate() - offset);
    result.push({
      date: formatIsoDateUTC(current),
      day: INDONESIAN_DAYS[current.getUTCDay()],
    });
  }
  return result;
};

export async function getDashboardSummary(daysQuery) {
  const days = daysQuery === undefined ? 7 : Number(daysQuery);
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    throw new AppError('Parameter days harus berupa bilangan bulat antara 1 dan 30', {
      statusCode: 422,
      errorCode: 'VALIDATION_ERROR',
    });
  }

  const [kpiRow, maxTxDate, lowStockRows, recentTransactions] = await Promise.all([
    dashboardRepository.getKpiStats(),
    dashboardRepository.getLatestTransactionDate(),
    dashboardRepository.getLowStockItems(4),
    dashboardRepository.getRecentTransactions(4),
  ]);

  const totalProducts = Number(kpiRow.totalProducts) || 0;
  const safeCount = Number(kpiRow.safeCount) || 0;
  const stockHealthPercentage =
    totalProducts === 0 ? 0 : Math.round((safeCount / totalProducts) * 100);

  const anchorDate = maxTxDate || formatIsoDateUTC(new Date());
  const dateWindow = buildDateWindow(anchorDate, days);
  const startDate = dateWindow[0].date;
  const endDate = dateWindow[dateWindow.length - 1].date;

  const flowRows = await dashboardRepository.getStockFlowByDateRange(startDate, endDate);
  const flowMap = new Map(
    flowRows.map((row) => [
      row.txDate,
      { masuk: Number(row.masuk) || 0, keluar: Number(row.keluar) || 0 },
    ])
  );

  const stockFlow = dateWindow.map(({ date, day }) => {
    const totals = flowMap.get(date) || { masuk: 0, keluar: 0 };
    return { date, day, masuk: totals.masuk, keluar: totals.keluar };
  });

  const lowStockItems = lowStockRows.map((item) => ({
    id: item.id,
    name: item.name,
    unit: item.unit,
    stock: Number(item.stock),
    minStock: Number(item.minStock),
    status: Number(item.stock) === 0 ? 'Habis' : 'Menipis',
  }));

  return {
    summary: {
      kpi: {
        totalProducts,
        totalStockUnits: Number(kpiRow.totalStockUnits) || 0,
        lowStockCount: Number(kpiRow.lowStockCount) || 0,
        totalInventoryValue: Number(kpiRow.totalInventoryValue) || 0,
        stockHealthPercentage,
      },
      stockFlow,
      lowStockItems,
      recentTransactions: recentTransactions.map((tx) => ({
        ...tx,
        qty: Number(tx.qty),
      })),
    },
    meta: { days },
  };
}

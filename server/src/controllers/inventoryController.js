import { getInventoryReport, getLowStockProducts, getExpiringBatchesList } from '../services/inventoryService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getInventory = asyncHandler(async (req, res) => {
  const result = await getInventoryReport({
    search: req.query.search,
    category: req.query.category,
    lowStockOnly: req.query.lowStock === '1' || req.query.lowStock === 'true',
    page: Math.max(1, Number(req.query.page) || 1),
    limit: Math.min(100, Math.max(1, Number(req.query.limit) || 20)),
  });
  res.json(result);
});

export const getLowStock = asyncHandler(async (req, res) => {
  const result = await getLowStockProducts({
    page: Math.max(1, Number(req.query.page) || 1),
    limit: Math.min(100, Math.max(1, Number(req.query.limit) || 20)),
  });
  res.json(result);
});

export const getExpiring = asyncHandler(async (req, res) => {
  const result = await getExpiringBatchesList({
    days: Number(req.query.days) || 90,
    page: Math.max(1, Number(req.query.page) || 1),
    limit: Math.min(100, Math.max(1, Number(req.query.limit) || 20)),
  });
  res.json(result);
});

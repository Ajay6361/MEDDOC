import { httpError } from '../utils/httpError.js';

export const SORT_OPTIONS = ['relevance', 'price_asc', 'price_desc', 'discount_desc', 'newest'];
const RX_FILTERS = ['all', 'required', 'otc'];
const MAX_LIMIT = 48;

const toNumber = (value, name) => {
  if (value === undefined || value === '') return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw httpError(400, `${name} must be a non-negative number`);
  return n;
};

// Validates and normalises the catalogue query string. Never trust raw query values.
export function parseProductQuery(raw = {}) {
  const search = typeof raw.q === 'string' ? raw.q.trim().slice(0, 100) : '';
  const category = typeof raw.category === 'string' ? raw.category.trim().toLowerCase().slice(0, 60) : undefined;

  const brands = typeof raw.brand === 'string'
    ? raw.brand.split(',').map((b) => b.trim()).filter(Boolean).slice(0, 20)
    : [];

  const rx = raw.rx === undefined ? 'all' : String(raw.rx);
  if (!RX_FILTERS.includes(rx)) throw httpError(400, 'rx must be all, required or otc');

  const sort = raw.sort === undefined ? 'relevance' : String(raw.sort);
  if (!SORT_OPTIONS.includes(sort)) throw httpError(400, `sort must be one of ${SORT_OPTIONS.join(', ')}`);

  const priceMin = toNumber(raw.priceMin, 'priceMin');
  const priceMax = toNumber(raw.priceMax, 'priceMax');
  if (priceMin !== undefined && priceMax !== undefined && priceMin > priceMax) {
    throw httpError(400, 'priceMin cannot be greater than priceMax');
  }

  const minDiscount = toNumber(raw.minDiscount, 'minDiscount');
  if (minDiscount !== undefined && minDiscount > 100) throw httpError(400, 'minDiscount cannot exceed 100');

  const page = Math.max(1, Math.floor(toNumber(raw.page, 'page') ?? 1));
  const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(toNumber(raw.limit, 'limit') ?? 12)));

  return {
    search,
    category,
    brands,
    rx,
    sort,
    priceMin,
    priceMax,
    minDiscount,
    page,
    limit,
    quickDelivery: raw.quickDelivery === '1' || raw.quickDelivery === 'true',
    inStock: raw.inStock === '1' || raw.inStock === 'true',
  };
}

export function parseSlug(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9-]{1,120}$/.test(slug)) {
    throw httpError(400, 'Invalid product identifier');
  }
  return slug;
}

import Product from '../models/Product.js';
import { httpError } from '../utils/httpError.js';

// Only these fields are ever returned to customers. Stock counts and internal fields stay on the server.
const PUBLIC_PROJECTION = {
  _id: 1,
  name: 1,
  slug: 1,
  brand: 1,
  category: 1,
  composition: 1,
  packSize: 1,
  description: 1,
  price: 1,
  mrp: 1,
  discountPercent: 1,
  requiresPrescription: 1,
  quickDelivery: 1,
  imageUrl: 1,
  inStock: { $gt: ['$stock', 0] },
};

const SORT_STAGE = {
  relevance: { name: 1 },
  price_asc: { price: 1, name: 1 },
  price_desc: { price: -1, name: 1 },
  discount_desc: { discountPercent: -1, name: 1 },
  newest: { createdAt: -1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Discount is calculated on the server from MRP and price. Clients cannot set it.
const DISCOUNT_STAGE = {
  $addFields: {
    discountPercent: {
      $cond: [
        { $and: [{ $gt: ['$mrp', 0] }, { $gt: ['$mrp', '$price'] }] },
        { $round: [{ $multiply: [{ $divide: [{ $subtract: ['$mrp', '$price'] }, '$mrp'] }, 100] }, 0] },
        0,
      ],
    },
  },
};

export async function listProducts(q) {
  const match = { isActive: true };
  if (q.category) match.category = q.category;
  if (q.brands.length) match.brand = { $in: q.brands };
  if (q.rx === 'required') match.requiresPrescription = true;
  if (q.rx === 'otc') match.requiresPrescription = false;
  if (q.quickDelivery) match.quickDelivery = true;
  if (q.inStock) match.stock = { $gt: 0 };
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search), 'i');
    match.$or = [{ name: rx }, { brand: rx }, { composition: rx }, { category: rx }];
  }

  const pipeline = [{ $match: match }, DISCOUNT_STAGE];

  const priceFilter = {};
  if (q.priceMin !== undefined) priceFilter.$gte = q.priceMin;
  if (q.priceMax !== undefined) priceFilter.$lte = q.priceMax;
  if (Object.keys(priceFilter).length) pipeline.push({ $match: { price: priceFilter } });
  if (q.minDiscount !== undefined) pipeline.push({ $match: { discountPercent: { $gte: q.minDiscount } } });

  pipeline.push({
    $facet: {
      items: [
        { $sort: SORT_STAGE[q.sort] },
        { $skip: (q.page - 1) * q.limit },
        { $limit: q.limit },
        { $project: PUBLIC_PROJECTION },
      ],
      total: [{ $count: 'count' }],
    },
  });

  const [result] = await Product.aggregate(pipeline);
  const total = result.total[0]?.count ?? 0;
  return {
    items: result.items,
    total,
    page: q.page,
    limit: q.limit,
    totalPages: Math.max(1, Math.ceil(total / q.limit)),
  };
}

export async function getProductBySlug(slug) {
  const [product] = await Product.aggregate([
    { $match: { slug, isActive: true } },
    DISCOUNT_STAGE,
    { $project: PUBLIC_PROJECTION },
  ]);
  if (!product) throw httpError(404, 'Product not found');
  return product;
}

export async function listBrands() {
  return Product.distinct('brand', { isActive: true }).then((b) => b.sort((x, y) => x.localeCompare(y)));
}

export async function listCategories() {
  return Product.distinct('category', { isActive: true }).then((c) => c.sort());
}

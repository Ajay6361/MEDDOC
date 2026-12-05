import { parseProductQuery, parseSlug } from '../validators/productQuery.js';
import * as productService from '../services/productService.js';

export async function list(req, res, next) {
  try {
    const query = parseProductQuery(req.query);
    res.json(await productService.listProducts(query));
  } catch (err) {
    next(err);
  }
}

export async function getOne(req, res, next) {
  try {
    const slug = parseSlug(req.params.slug);
    res.json({ product: await productService.getProductBySlug(slug) });
  } catch (err) {
    next(err);
  }
}

export async function brands(req, res, next) {
  try {
    res.json({ brands: await productService.listBrands() });
  } catch (err) {
    next(err);
  }
}

export async function categories(req, res, next) {
  try {
    res.json({ categories: await productService.listCategories() });
  } catch (err) {
    next(err);
  }
}

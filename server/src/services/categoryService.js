import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { httpError } from '../utils/httpError.js';

export async function listCategoriesAdmin() {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([{ $group: { _id: '$category', products: { $sum: 1 } } }]),
  ]);
  const byCat = new Map(counts.map((c) => [c._id, c.products]));
  return categories.map((c) => ({ ...c, products: byCat.get(c.slug) ?? 0 }));
}

export async function createCategory({ name, slug }) {
  if (await Category.exists({ slug })) throw httpError(409, 'A category with this slug already exists');
  return Category.create({ name, slug });
}

export async function updateCategory(id, data) {
  const cat = await Category.findByIdAndUpdate(id, data, { new: true });
  if (!cat) throw httpError(404, 'Category not found');
  return cat;
}

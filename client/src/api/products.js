import http from './http.js';

export const getProducts = (params) => http.get('/products', { params }).then((r) => r.data);
export const getBrands = () => http.get('/products/brands').then((r) => r.data.brands);
export const getCategories = () => http.get('/products/categories').then((r) => r.data.categories);
export const getProduct = (slug) => http.get(`/products/${encodeURIComponent(slug)}`).then((r) => r.data.product);

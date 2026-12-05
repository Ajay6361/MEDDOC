import http from './http.js';

const data = (p) => p.then((r) => r.data);

export const authApi = {
  me: () => data(http.get('/auth/me')).then((d) => d.user),
  login: (body) => data(http.post('/auth/login', body)).then((d) => d.user),
  register: (body) => data(http.post('/auth/register', body)).then((d) => d.user),
  logout: () => http.post('/auth/logout'),
  updateMe: (body) => data(http.patch('/auth/me', body)).then((d) => d.user),
  changePassword: (body) => http.post('/auth/change-password', body),
};

export const addressApi = {
  list: () => data(http.get('/addresses')).then((d) => d.addresses),
  add: (body) => data(http.post('/addresses', body)).then((d) => d.addresses),
  update: (id, body) => data(http.put(`/addresses/${id}`, body)).then((d) => d.addresses),
  remove: (id) => data(http.delete(`/addresses/${id}`)).then((d) => d.addresses),
};

export const cartApi = {
  get: () => data(http.get('/cart')),
  add: (productId, qty = 1) => data(http.post('/cart/items', { productId, qty })),
  update: (productId, qty) => data(http.patch(`/cart/items/${productId}`, { qty })),
  remove: (productId) => data(http.delete(`/cart/items/${productId}`)),
};

export const orderApi = {
  create: (body) => data(http.post('/orders', body)),
  confirmPayment: (id, body) => data(http.post(`/orders/${id}/confirm-payment`, body)),
  list: () => data(http.get('/orders')).then((d) => d.orders),
  get: (id) => data(http.get(`/orders/${id}`)).then((d) => d.order),
  cancel: (id) => data(http.post(`/orders/${id}/cancel`)).then((d) => d.order),
};

export const prescriptionApi = {
  list: () => data(http.get('/prescriptions')).then((d) => d.prescriptions),
  upload: (formData) => data(http.post('/prescriptions', formData, { headers: { 'Content-Type': 'multipart/form-data' } })).then((d) => d.prescription),
  fileUrl: (id) => `/api/prescriptions/${id}/file`,
};

export const contactApi = {
  submit: (body) => data(http.post('/contact', body)).then((d) => d.message),
};

export const adminApi = {
  scanBulkInvoice: (file) => {
    const formData = new FormData();
    formData.append('invoice', file);
    return data(http.post('/admin/products/bulk/scan-invoice', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    }));
  },
  bulkProducts: (rows) => data(http.post('/admin/products/bulk', { rows })).then((d) => d.summary),
  dashboard: () => data(http.get('/admin/dashboard')),
  salesReport: (params) => data(http.get('/admin/reports/sales', { params })),
  orders: (params) => data(http.get('/admin/orders', { params })),
  order: (id) => data(http.get(`/admin/orders/${id}`)).then((d) => d.order),
  updateOrderStatus: (id, body) => data(http.patch(`/admin/orders/${id}/status`, body)).then((d) => d.order),
  refund: (id, body) => data(http.post(`/admin/orders/${id}/refund`, body)).then((d) => d.order),
  payments: (params) => data(http.get('/admin/payments', { params })),
  prescriptions: (params) => data(http.get('/admin/prescriptions', { params })),
  reviewPrescription: (id, body) => data(http.patch(`/admin/prescriptions/${id}/review`, body)),
  products: (params) => data(http.get('/admin/products', { params })),
  createProduct: (body) => data(http.post('/admin/products', body)).then((d) => d.product),
  updateProduct: (id, body) => data(http.patch(`/admin/products/${id}`, body)).then((d) => d.product),
  archiveProduct: (id) => data(http.delete(`/admin/products/${id}`)).then((d) => d.product),
  deleteProduct: (id) => data(http.delete(`/admin/products/${id}/permanent`)),
  adjustStock: (id, body) => data(http.post(`/admin/products/${id}/stock`, body)).then((d) => d.product),
  batches: (id) => data(http.get(`/admin/products/${id}/batches`)).then((d) => d.batches),
  writeOff: (id, body) => data(http.post(`/admin/products/${id}/write-off`, body)).then((d) => d.product),
  movements: (id) => data(http.get(`/admin/products/${id}/movements`)).then((d) => d.movements),
  categories: () => data(http.get('/admin/categories')).then((d) => d.categories),
  createCategory: (body) => data(http.post('/admin/categories', body)).then((d) => d.category),
  customers: (params) => data(http.get('/admin/customers', { params })),
  setCustomerActive: (id, isActive) => data(http.patch(`/admin/customers/${id}`, { isActive })),
  contacts: (params) => data(http.get('/admin/contacts', { params })),
  closeContact: (id) => data(http.patch(`/admin/contacts/${id}`, { status: 'closed' })),
  audit: (params) => data(http.get('/admin/audit', { params })),
};

export const invoiceApi = {
  list: (params) => data(http.get('/invoices', { params })),
  get: (id) => data(http.get(`/invoices/${id}`)).then((d) => d.invoice),
  fileUrl: (id) => `/api/invoices/${id}/file`,
};

export const inventoryApi = {
  overview: (params) => data(http.get('/inventory', { params })),
  lowStock: (params) => data(http.get('/inventory/low-stock', { params })),
  expiring: (params) => data(http.get('/inventory/expiring', { params })),
};

export const supplierApi = {
  list: (params) => data(http.get('/suppliers', { params })),
  get: (id) => data(http.get(`/suppliers/${id}`)),
  create: (body) => data(http.post('/suppliers', body)).then((d) => d.supplier),
  update: (id, body) => data(http.patch(`/suppliers/${id}`, body)).then((d) => d.supplier),
};

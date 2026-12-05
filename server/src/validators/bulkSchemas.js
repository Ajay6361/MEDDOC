import { z } from 'zod';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date format YYYY-MM-DD');

export const bulkRowSchema = z
  .object({
    name: z.string().trim().min(2, 'Medicine name is required').max(160),
    brand: z.string().trim().min(1, 'Brand is required').max(80),
    category: z.string().trim().min(2, 'Category is required').max(60).transform((c) => c.toLowerCase().replace(/\s+/g, '-')),
    packSize: z.string().trim().max(60).nullable().optional(),
    batchNumber: z.string().trim().max(30).nullable().optional().transform((v) => (v ? v.toUpperCase() : null)),
    expiryDate: isoDate.nullable().optional().transform((v) => v || null),
    quantity: z.number().int().min(0).max(1000000),
    freeQuantity: z.number().int().min(0).max(1000000).default(0),
    mrp: z.number().min(0).max(1000000),
    price: z.number().min(0.01, 'Price is required').max(1000000),
    purchasePrice: z.number().min(0).max(1000000).nullable().optional(),
    requiresPrescription: z.boolean(),
    isActive: z.boolean(),
  })
  .refine((r) => r.price <= r.mrp, { message: 'Price cannot be higher than MRP', path: ['price'] })
  .refine((r) => r.quantity + r.freeQuantity <= 1000000, { message: 'Total quantity cannot exceed 1000000', path: ['quantity'] })
  .refine((r) => !r.batchNumber || r.expiryDate, { message: 'A batch needs an expiry date', path: ['expiryDate'] })
  .refine((r) => !r.expiryDate || r.batchNumber, { message: 'An expiry date needs a batch number', path: ['batchNumber'] });

export const bulkProductsSchema = z.object({
  rows: z.array(bulkRowSchema).min(1, 'Add at least one medicine').max(300, 'Import up to 300 medicines at a time'),
});

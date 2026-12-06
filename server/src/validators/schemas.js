import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const phone = z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');
const pincode = z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode');

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  phone: phone.optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

export const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  fullName: z.string().trim().min(2).max(80),
  phone,
  line1: z.string().trim().min(5).max(120),
  line2: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  postalCode: pincode,
  isDefault: z.boolean().optional(),
});

export const cartAddSchema = z.object({
  productId: objectId,
  qty: z.number().int().min(1).max(10).default(1),
});

export const cartUpdateSchema = z.object({
  qty: z.number().int().min(1).max(10),
});

export const createOrderSchema = z.object({
  addressId: objectId,
  prescriptionId: objectId.optional(),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(5).max(100),
  razorpay_payment_id: z.string().min(5).max(100),
  razorpay_signature: z.string().min(10).max(200),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(120),
  phone: z.string().trim().max(20).optional(),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(2000),
});

export const productBaseSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,120}$/, 'Slug may contain lowercase letters, numbers and hyphens'),
  brand: z.string().trim().min(2).max(80),
  category: z.string().trim().min(2).max(60),
  composition: z.string().trim().max(200).optional(),
  packSize: z.string().trim().max(60).optional(),
  description: z.string().trim().max(2000).optional(),
  price: z.number().min(0).max(1000000),
  mrp: z.number().min(0).max(1000000).optional(),
  stock: z.number().int().min(0).max(1000000),
  lowStockThreshold: z.number().int().min(0).max(10000).optional(),
  requiresPrescription: z.boolean().optional(),
  quickDelivery: z.boolean().optional(),
  imageUrl: z.string().trim().url().max(500).optional().or(z.literal('')),
  isActive: z.boolean().optional(),
});

export const productInputSchema = productBaseSchema.refine(
  (p) => p.mrp === undefined || p.mrp >= p.price,
  { message: 'MRP cannot be lower than price', path: ['mrp'] }
);
export const productPatchSchema = productBaseSchema.partial();

export const stockAdjustSchema = z.object({
  change: z.number().int().min(-100000).max(100000).refine((n) => n !== 0, 'Change cannot be zero'),
  note: z.string().trim().min(3).max(200),
});

export const orderStatusSchema = z.object({
  status: z.enum(['packed', 'dispatched', 'delivered', 'cancelled']),
  note: z.string().trim().max(200).optional(),
});

export const prescriptionReviewSchema = z
  .object({
    status: z.enum(['approved', 'rejected']),
    reviewNote: z.string().trim().min(3).max(500),
    coveredProductIds: z.array(z.string().regex(/^[a-f0-9]{24}$/)).max(50).optional(),
  })
  .refine((d) => d.status !== 'approved' || (d.coveredProductIds && d.coveredProductIds.length > 0), {
    message: 'Choose the medicines this prescription covers before approving',
    path: ['coveredProductIds'],
  });

export const refundSchema = z.object({
  amountPaise: z.number().int().positive().optional(),
});

export const writeOffSchema = z.object({
  batchId: objectId.optional(),
  quantity: z.number().int().min(1).max(100000),
  reason: z.enum(['expired', 'damaged', 'returned_to_supplier', 'other']),
  note: z.string().trim().max(200).optional(),
});
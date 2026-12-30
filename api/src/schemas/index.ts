import { z } from 'zod';

/**
 * Shared Zod schemas = the single validation contract for the API.
 * `.strict()` rejects unknown fields at every trust boundary
 * (Laravel analogue: FormRequest rules + authorization).
 */

export const idParams = z.strictObject({ id: z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid id') });

export const paginationQuery = z.strictObject({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(120).optional(),
});

export const registerSchema = z.strictObject({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(128),
  businessNameAr: z.string().trim().min(2).max(160),
  businessNameEn: z.string().trim().max(160).optional(),
  vatNumber: z.string().regex(/^\d{15}$/, 'Must be 15 digits'),
  crNumber: z.string().trim().max(20).optional(),
  addressLine: z.string().trim().min(3).max(240),
  city: z.string().trim().max(80).optional(),
});

export const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(128),
});

const vatNumberField = z
  .string()
  .regex(/^\d{15}$/, 'Must be 15 digits')
  .optional();

export const businessUpdateSchema = z.strictObject({
  nameAr: z.string().trim().min(2).max(160).optional(),
  nameEn: z.string().trim().max(160).optional(),
  vatNumber: z.string().regex(/^\d{15}$/, 'Must be 15 digits').optional(),
  crNumber: z.string().trim().max(20).optional(),
  addressLine: z.string().trim().min(3).max(240).optional(),
  city: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().toLowerCase().email().optional(),
});

export const customerCreateSchema = z.strictObject({
  name: z.string().trim().min(2).max(160),
  vatNumber: vatNumberField,
  email: z.string().trim().toLowerCase().email().optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(240).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const customerUpdateSchema = customerCreateSchema.partial();

export const productCreateSchema = z.strictObject({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(500).optional(),
  /** Integer halalas. The web layer converts SAR input before sending. */
  unitPrice: z.number().int().min(0),
  vatRate: z.number().int().min(0).max(100).default(15),
  unit: z.string().trim().max(30).optional(),
});

export const productUpdateSchema = productCreateSchema.partial();

const invoiceLineSchema = z.strictObject({
  description: z.string().trim().min(1).max(240),
  quantity: z.number().positive().max(1_000_000),
  unit: z.string().trim().max(30).optional(),
  unitPrice: z.number().int().min(0),
  discount: z.number().int().min(0).default(0),
  vatRate: z.number().int().min(0).max(100).default(15),
});

const isoDate = z.string().datetime({ offset: true }).or(z.string().datetime());

export const invoiceCreateSchema = z.strictObject({
  customerId: z.string().regex(/^[a-f\d]{24}$/i),
  dueDate: isoDate.optional(),
  notes: z.string().trim().max(500).optional(),
  lines: z.array(invoiceLineSchema).min(1).max(100),
});

export const invoiceUpdateSchema = invoiceCreateSchema.partial();

export const invoiceIssueSchema = z.strictObject({
  issueDate: isoDate.optional(),
  dueDate: isoDate.optional(),
});

export const invoicePaymentSchema = z.strictObject({
  paidAt: isoDate.optional(),
  note: z.string().trim().max(240).optional(),
});

export const invoiceCancelSchema = z.strictObject({
  reason: z.string().trim().min(3).max(500),
});

export const invoiceListQuery = paginationQuery.extend({
  status: z.enum(['Draft', 'Issued', 'Paid', 'Cancelled']).optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
});

export const invoiceDateRangeQuery = z.strictObject({
  from: isoDate.optional(),
  to: isoDate.optional(),
});

import { z } from 'zod';

/** Shared client-side schemas (mirrors api/src/schemas, SAR decimal inputs
 * are converted to integer halalas before submission). */

const decimalSar = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'invalidAmount');

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const signupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  businessNameAr: z.string().min(2),
  businessNameEn: z.string().optional(),
  vatNumber: z.string().regex(/^\d{15}$/, 'vatNumber'),
  crNumber: z.string().optional(),
  addressLine: z.string().min(3),
  city: z.string().optional(),
});

export const customerSchema = z.object({
  name: z.string().min(2),
  vatNumber: z.union([z.literal(''), z.string().regex(/^\d{15}$/)]).optional(),
  email: z.union([z.literal(''), z.string().email()]).optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
});

export const productSchema = z.object({
  name: z.string().min(2),
  unitPriceSar: decimalSar,
  vatRate: z.coerce.number().int().min(0).max(100).default(15),
  unit: z.string().optional(),
});

export const invoiceLineSchema = z.object({
  description: z.string().min(1),
  quantity: z.coerce.number().positive(),
  unitPriceSar: decimalSar,
  discountSar: z.union([decimalSar, z.literal('0')]).default('0'),
  vatRate: z.coerce.number().int().min(0).max(100).default(15),
});

export const invoiceFormSchema = z.object({
  customerId: z.string().min(1),
  dueDate: z.string().optional(),
  notes: z.string().optional(),
  lines: z.array(invoiceLineSchema).min(1),
});

export type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;

export const cancelSchema = z.object({ reason: z.string().min(3) });

export function sarToHalalas(value: string): number {
  const [whole, frac = ''] = value.split('.');
  const fracPadded = (frac + '00').slice(0, 2);
  return Number(whole) * 100 + Number(fracPadded);
}

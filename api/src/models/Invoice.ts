import { Schema, model, Types, HydratedDocument } from 'mongoose';

export type InvoiceStatus = 'Draft' | 'Issued' | 'Paid' | 'Cancelled';

export interface IInvoiceLine {
  description: string;
  quantity: number;
  unit?: string;
  /** Integer halalas. */
  unitPrice: number;
  /** Integer halalas. */
  discount: number;
  /** Percentage, default 15. */
  vatRate: number;
  /** Integer halalas; subtotal, VAT and total as computed at issue. */
  subtotal: number;
  vat: number;
  total: number;
}

export interface ISellerSnapshot {
  nameAr: string;
  nameEn?: string;
  vatNumber: string;
  addressLine: string;
  city?: string;
}

export interface ICustomerSnapshot {
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface IInvoice {
  businessId: Types.ObjectId;
  customerId: Types.ObjectId;
  status: InvoiceStatus;
  issueDate?: Date;
  dueDate?: Date;
  paidAt?: Date;
  cancelReason?: string;
  invoiceNumber?: string;
  notes?: string;
  lines: IInvoiceLine[];
  /** All integer halalas. */
  invoiceSubtotal: number;
  invoiceVat: number;
  invoiceTotal: number;
  qrPayload?: string;
  sellerSnapshot?: ISellerSnapshot;
  customerSnapshot?: ICustomerSnapshot;
  createdAt?: Date;
  updatedAt?: Date;
}

const lineSchema = new Schema<IInvoiceLine>(
  {
    description: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    discount: { type: Number, required: true, default: 0, min: 0 },
    vatRate: { type: Number, required: true, default: 15, min: 0, max: 100 },
    subtotal: { type: Number, required: true },
    vat: { type: Number, required: true },
    total: { type: Number, required: true },
  },
  { _id: false },
);

const invoiceSchema = new Schema<IInvoice>(
  {
    businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    status: { type: String, enum: ['Draft', 'Issued', 'Paid', 'Cancelled'], default: 'Draft' },
    issueDate: { type: Date },
    dueDate: { type: Date },
    paidAt: { type: Date },
    cancelReason: { type: String, trim: true },
    invoiceNumber: { type: String },
    notes: { type: String, trim: true },
    lines: { type: [lineSchema], required: true },
    invoiceSubtotal: { type: Number, required: true, default: 0 },
    invoiceVat: { type: Number, required: true, default: 0 },
    invoiceTotal: { type: Number, required: true, default: 0 },
    qrPayload: { type: String },
    sellerSnapshot: {
      type: {
        nameAr: { type: String, required: true },
        nameEn: { type: String },
        vatNumber: { type: String, required: true },
        addressLine: { type: String, required: true },
        city: { type: String },
      },
      _id: false,
    },
    customerSnapshot: {
      type: {
        name: { type: String, required: true },
        vatNumber: { type: String },
        email: { type: String },
        phone: { type: String },
        address: { type: String },
      },
      _id: false,
    },
  },
  { timestamps: true },
);

// Gapless numbering: partial unique index applies only once a number exists
// (i.e. after issue), including Paid and Cancelled invoices.
invoiceSchema.index(
  { businessId: 1, invoiceNumber: 1 },
  { unique: true, partialFilterExpression: { invoiceNumber: { $exists: true } } },
);
// Dashboard and overdue queries.
invoiceSchema.index({ businessId: 1, status: 1, dueDate: 1 });
// Monthly aggregation and date filters.
invoiceSchema.index({ businessId: 1, issueDate: 1 });

export type InvoiceDocument = HydratedDocument<IInvoice>;

export const Invoice = model<IInvoice>('Invoice', invoiceSchema);

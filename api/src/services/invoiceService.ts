import { Types, type FilterQuery } from 'mongoose';
import { Business } from '../models/Business';
import { Customer } from '../models/Customer';
import { Invoice, type InvoiceDocument, type InvoiceStatus, type IInvoiceLine } from '../models/Invoice';
import { startOfTodayUtc } from '../utils/dates';
import { conflict, invalidState, notFound } from '../utils/errors';
import { nextInvoiceNumber } from './numbering';
import { computeInvoiceTotals, computeLine, type ComputedLine } from './vat';
import { buildInvoiceQrPayload } from './zatcaQr';

export interface AuthUser {
  id: string;
  email: string;
  role: 'owner' | 'accountant';
  businessId: string;
}

export interface DraftLineInput {
  description: string;
  quantity: number;
  unit?: string;
  unitPrice: number;
  discount?: number;
  vatRate?: number;
}

export interface DraftInput {
  customerId: string;
  dueDate?: string;
  notes?: string;
  lines: DraftLineInput[];
}

export interface InvoiceListQuery {
  status?: InvoiceStatus;
  from?: string;
  to?: string;
  search?: string;
  page: number;
  limit: number;
}

export interface SerializedInvoice {
  id: string;
  status: InvoiceStatus | 'Overdue';
  baseStatus: InvoiceStatus;
  isOverdue: boolean;
  invoiceNumber?: string;
  issueDate?: string;
  dueDate?: string;
  paidAt?: string;
  cancelReason?: string;
  notes?: string;
  customerId: string;
  customerName?: string;
  lines: IInvoiceLine[];
  subtotal: number;
  vat: number;
  total: number;
  qrPayload?: string;
  sellerSnapshot?: unknown;
  customerSnapshot?: unknown;
  createdAt?: string;
}

function bid(user: AuthUser): Types.ObjectId {
  return new Types.ObjectId(user.businessId);
}

function scopedFilter(user: AuthUser): FilterQuery<InvoiceDocument> {
  return { businessId: bid(user) } as FilterQuery<InvoiceDocument>;
}

/** Overdue is DERIVED at read time (due date passed and still issued),
 * never stored - see the invoice lifecycle rules in blueprint section 8. */
export function serializeInvoice(doc: InvoiceDocument, customerName?: string): SerializedInvoice {
  const isOverdue =
    doc.status === 'Issued' && doc.dueDate !== undefined && doc.dueDate.getTime() < startOfTodayUtc().getTime();
  return {
    id: String(doc._id),
    status: isOverdue ? 'Overdue' : doc.status,
    baseStatus: doc.status,
    isOverdue,
    invoiceNumber: doc.invoiceNumber,
    issueDate: doc.issueDate?.toISOString(),
    dueDate: doc.dueDate?.toISOString(),
    paidAt: doc.paidAt?.toISOString(),
    cancelReason: doc.cancelReason,
    notes: doc.notes,
    customerId: String(doc.customerId),
    customerName: customerName ?? doc.customerSnapshot?.name,
    lines: doc.lines.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      unit: line.unit,
      unitPrice: line.unitPrice,
      discount: line.discount,
      vatRate: line.vatRate,
      subtotal: line.subtotal,
      vat: line.vat,
      total: line.total,
    })) as IInvoiceLine[],
    subtotal: doc.invoiceSubtotal,
    vat: doc.invoiceVat,
    total: doc.invoiceTotal,
    qrPayload: doc.qrPayload,
    sellerSnapshot: doc.sellerSnapshot,
    customerSnapshot: doc.customerSnapshot,
    createdAt: doc.createdAt?.toISOString(),
  };
}

function computeLines(input: DraftLineInput[]): {
  stored: ComputedLine[];
  totals: { subtotal: number; vat: number; total: number };
} {
  const computed = input.map((line) =>
    computeLine({
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      discount: line.discount,
      vatRate: line.vatRate,
    }),
  );
  return { stored: computed, totals: computeInvoiceTotals(computed) };
}

function toStoredLines(input: DraftLineInput[], computed: ComputedLine[]): IInvoiceLine[] {
  return input.map((line, index) => ({
    description: line.description,
    quantity: line.quantity,
    unit: line.unit,
    unitPrice: line.unitPrice,
    discount: line.discount ?? 0,
    vatRate: line.vatRate ?? 15,
    subtotal: computed[index].subtotal,
    vat: computed[index].vat,
    total: computed[index].total,
  }));
}

function existingLinesAsInput(doc: InvoiceDocument): DraftLineInput[] {
  return doc.lines.map((line) => ({
    description: line.description,
    quantity: line.quantity,
    unit: line.unit,
    unitPrice: line.unitPrice,
    discount: line.discount,
    vatRate: line.vatRate,
  }));
}

async function assertCustomerInBusiness(businessId: Types.ObjectId, customerId: string): Promise<void> {
  const count = await Customer.countDocuments({ _id: new Types.ObjectId(customerId), businessId });
  if (count === 0) throw notFound('Customer not found');
}

export async function createDraft(user: AuthUser, input: DraftInput): Promise<SerializedInvoice> {
  const businessId = bid(user);
  await assertCustomerInBusiness(businessId, input.customerId);
  const { stored, totals } = computeLines(input.lines);
  const doc = (await Invoice.create({
    businessId,
    customerId: new Types.ObjectId(input.customerId),
    status: 'Draft',
    dueDate: input.dueDate ? new Date(input.dueDate) : undefined,
    notes: input.notes,
    lines: toStoredLines(input.lines, stored),
    invoiceSubtotal: totals.subtotal,
    invoiceVat: totals.vat,
    invoiceTotal: totals.total,
  } as never)) as unknown as InvoiceDocument;
  const customer = await Customer.findById(input.customerId).select('name');
  return serializeInvoice(doc, customer?.name);
}

export async function updateDraft(user: AuthUser, id: string, input: Partial<DraftInput>): Promise<SerializedInvoice> {
  const businessId = bid(user);
  const existing = await Invoice.findOne({ _id: new Types.ObjectId(id), businessId });
  if (!existing) throw notFound('Invoice not found');
  if (existing.status !== 'Draft') throw invalidState('Only draft invoices can be edited');

  const lines = input.lines ?? existingLinesAsInput(existing);
  const customerId = input.customerId ?? String(existing.customerId);
  await assertCustomerInBusiness(businessId, customerId);
  const { stored, totals } = computeLines(lines);

  existing.customerId = new Types.ObjectId(customerId);
  existing.lines = toStoredLines(lines, stored) as typeof existing.lines;
  existing.invoiceSubtotal = totals.subtotal;
  existing.invoiceVat = totals.vat;
  existing.invoiceTotal = totals.total;
  if (input.dueDate !== undefined) existing.dueDate = input.dueDate ? new Date(input.dueDate) : undefined;
  if (input.notes !== undefined) existing.notes = input.notes;
  await existing.save();

  const customer = await Customer.findById(customerId).select('name');
  return serializeInvoice(existing, customer?.name);
}

export async function deleteDraft(user: AuthUser, id: string): Promise<void> {
  const result = await Invoice.deleteOne({
    _id: new Types.ObjectId(id),
    businessId: bid(user),
    status: 'Draft',
  });
  if (result.deletedCount === 1) return;
  const exists = await Invoice.exists({ _id: new Types.ObjectId(id), businessId: bid(user) });
  if (exists) throw invalidState('Only draft invoices can be deleted');
  throw notFound('Invoice not found');
}

export async function getInvoice(user: AuthUser, id: string): Promise<SerializedInvoice> {
  const doc = await Invoice.findOne({ _id: new Types.ObjectId(id), businessId: bid(user) });
  if (!doc) throw notFound('Invoice not found');
  const customer = await Customer.findById(doc.customerId).select('name');
  return serializeInvoice(doc, customer?.name);
}

export async function listInvoices(user: AuthUser, query: InvoiceListQuery) {
  const businessId = bid(user);
  const filter: Record<string, unknown> = { businessId };
  if (query.status) filter.status = query.status;
  if (query.from || query.to) {
    const createdAt: Record<string, unknown> = {};
    if (query.from) createdAt.$gte = new Date(query.from);
    if (query.to) createdAt.$lte = new Date(query.to);
    filter.createdAt = createdAt;
  }
  if (query.search) {
    const matchingCustomerIds = await Customer.find({
      businessId,
      name: { $regex: escapeRegex(query.search), $options: 'i' },
    }).select('_id');
    filter.$or = [
      { customerId: { $in: matchingCustomerIds.map((c) => c._id) } },
      { invoiceNumber: { $regex: escapeRegex(query.search), $options: 'i' } },
      { 'customerSnapshot.name': { $regex: escapeRegex(query.search), $options: 'i' } },
      { 'lines.description': { $regex: escapeRegex(query.search), $options: 'i' } },
    ];
  }

  const total = await Invoice.countDocuments(filter as FilterQuery<InvoiceDocument>);
  const docs = await Invoice.find(filter as FilterQuery<InvoiceDocument>)
    .sort({ createdAt: -1 })
    .skip((query.page - 1) * query.limit)
    .limit(query.limit);
  const customerIds = [...new Set(docs.map((doc) => String(doc.customerId)))];
  const customers = await Customer.find({ _id: { $in: customerIds } }).select('name');
  const nameById = new Map(customers.map((c) => [String(c._id), c.name]));

  return {
    items: docs.map((doc) => serializeInvoice(doc, nameById.get(String(doc.customerId)))),
    total,
    page: query.page,
    limit: query.limit,
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface IssueInput {
  issueDate?: string;
  dueDate?: string;
}

/** Issue = assign a gapless number, snapshot seller and customer, compute
 * server-side halala totals, build the TLV QR payload, and lock the
 * document. The conditional findOneAndUpdate below is what makes an issued
 * invoice immutable: once status leaves Draft, no service path can rewrite
 * its financial fields. */
export async function issueInvoice(user: AuthUser, id: string, input: IssueInput = {}): Promise<SerializedInvoice> {
  const businessId = bid(user);
  const draft = await Invoice.findOne({ _id: new Types.ObjectId(id), businessId, status: 'Draft' });
  if (!draft) {
    const exists = await Invoice.exists({ _id: new Types.ObjectId(id), businessId });
    if (exists) throw invalidState('Only draft invoices can be issued');
    throw notFound('Invoice not found');
  }

  const [business, customer] = await Promise.all([
    Business.findById(businessId),
    Customer.findOne({ _id: draft.customerId, businessId }),
  ]);
  if (!business || !customer) throw conflict('Business or customer profile is missing');

  const issueDate = input.issueDate ? new Date(input.issueDate) : new Date();
  const dueDate = input.dueDate
    ? new Date(input.dueDate)
    : draft.dueDate
      ? draft.dueDate
      : new Date(issueDate.getTime() + 30 * 24 * 60 * 60 * 1000);

  const { totals } = computeLines(existingLinesAsInput(draft));

  const invoiceNumber = await nextInvoiceNumber(user.businessId, issueDate);
  const qrPayload = buildInvoiceQrPayload({
    sellerName: business.nameAr,
    sellerVatNumber: business.vatNumber,
    issueDate: issueDate.toISOString(),
    invoiceTotal: totals.total,
    invoiceVat: totals.vat,
  });

  const updated = await Invoice.findOneAndUpdate(
    { _id: draft._id, businessId, status: 'Draft' },
    {
      $set: {
        status: 'Issued' as InvoiceStatus,
        invoiceNumber,
        issueDate,
        dueDate,
        invoiceSubtotal: totals.subtotal,
        invoiceVat: totals.vat,
        invoiceTotal: totals.total,
        qrPayload,
        sellerSnapshot: {
          nameAr: business.nameAr,
          nameEn: business.nameEn,
          vatNumber: business.vatNumber,
          addressLine: business.addressLine,
          city: business.city,
        },
        customerSnapshot: {
          name: customer.name,
          vatNumber: customer.vatNumber,
          email: customer.email,
          phone: customer.phone,
          address: customer.address,
        },
      },
    },
    { new: true },
  );
  if (!updated) throw invalidState('Invoice was issued concurrently');
  return serializeInvoice(updated, customer.name);
}

export async function recordPayment(user: AuthUser, id: string, paidAt?: string): Promise<SerializedInvoice> {
  const businessId = bid(user);
  const updated = await Invoice.findOneAndUpdate(
    { _id: new Types.ObjectId(id), businessId, status: 'Issued' },
    { $set: { status: 'Paid' as InvoiceStatus, paidAt: paidAt ? new Date(paidAt) : new Date() } },
    { new: true },
  );
  if (!updated) {
    const exists = await Invoice.exists({ _id: new Types.ObjectId(id), businessId });
    if (exists) throw invalidState('Only issued invoices can be marked paid');
    throw notFound('Invoice not found');
  }
  return serializeInvoice(updated);
}

/** Cancelling requires the owner role (enforced by route middleware AND
 * re-checked here) and a stored reason; the number is never reused. */
export async function cancelInvoice(user: AuthUser, id: string, reason: string): Promise<SerializedInvoice> {
  if (user.role !== 'owner') {
    throw invalidState('Only the owner role can cancel an issued invoice');
  }
  const businessId = bid(user);
  const updated = await Invoice.findOneAndUpdate(
    { _id: new Types.ObjectId(id), businessId, status: 'Issued' },
    { $set: { status: 'Cancelled' as InvoiceStatus, cancelReason: reason } },
    { new: true },
  );
  if (!updated) {
    const exists = await Invoice.exists({ _id: new Types.ObjectId(id), businessId });
    if (exists) throw invalidState('Only issued invoices can be cancelled');
    throw notFound('Invoice not found');
  }
  return serializeInvoice(updated);
}

export interface DashboardSummary {
  billed: number;
  collected: number;
  outstanding: number;
  overdueTotal: number;
  overdueCount: number;
  counts: Record<InvoiceStatus, number>;
  recentInvoiceIds: string[];
}

export async function dashboardSummary(businessIdStr: string): Promise<DashboardSummary> {
  const businessId = new Types.ObjectId(businessIdStr);
  const today = startOfTodayUtc();
  const [agg] = await Invoice.aggregate<{
    billed: number;
    collected: number;
    outstanding: number;
    overdueTotal: number;
    overdueCount: number;
    drafts: number;
    issued: number;
    paid: number;
    cancelled: number;
  }>([
    { $match: { businessId } },
    {
      $group: {
        _id: null,
        billed: { $sum: { $cond: [{ $in: ['$status', ['Issued', 'Paid']] }, '$invoiceTotal', 0] } },
        collected: { $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, '$invoiceTotal', 0] } },
        outstanding: { $sum: { $cond: [{ $eq: ['$status', 'Issued'] }, '$invoiceTotal', 0] } },
        overdueTotal: {
          $sum: {
            $cond: [{ $and: [{ $eq: ['$status', 'Issued'] }, { $lt: ['$dueDate', today] }] }, '$invoiceTotal', 0],
          },
        },
        overdueCount: {
          $sum: { $cond: [{ $and: [{ $eq: ['$status', 'Issued'] }, { $lt: ['$dueDate', today] }] }, 1, 0] },
        },
        drafts: { $sum: { $cond: [{ $eq: ['$status', 'Draft'] }, 1, 0] } },
        issued: { $sum: { $cond: [{ $eq: ['$status', 'Issued'] }, 1, 0] } },
        paid: { $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ['$status', 'Cancelled'] }, 1, 0] } },
      },
    },
  ]);

  const recent = await Invoice.find({ businessId })
    .sort({ createdAt: -1 })
    .limit(5)
    .select('_id');

  const row = agg ?? {
    billed: 0,
    collected: 0,
    outstanding: 0,
    overdueTotal: 0,
    overdueCount: 0,
    drafts: 0,
    issued: 0,
    paid: 0,
    cancelled: 0,
  };
  return {
    billed: row.billed,
    collected: row.collected,
    outstanding: row.outstanding,
    overdueTotal: row.overdueTotal,
    overdueCount: row.overdueCount,
    counts: {
      Draft: row.drafts,
      Issued: row.issued,
      Paid: row.paid,
      Cancelled: row.cancelled,
    },
    recentInvoiceIds: recent.map((doc) => String(doc._id)),
  };
}

export interface MonthlyPoint {
  month: string;
  billed: number;
  collected: number;
}

export async function dashboardMonthly(businessIdStr: string): Promise<MonthlyPoint[]> {
  const businessId = new Types.ObjectId(businessIdStr);
  const rows = await Invoice.aggregate<{ _id: string; billed: number; collected: number }>([
    { $match: { businessId, status: { $in: ['Issued', 'Paid'] } } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$issueDate' } },
        billed: { $sum: '$invoiceTotal' },
        collected: { $sum: { $cond: [{ $eq: ['$status', 'Paid'] }, '$invoiceTotal', 0] } },
      },
    },
    { $sort: { _id: 1 } },
    { $limit: 12 },
  ]);
  return rows.map((row) => ({ month: row._id, billed: row.billed, collected: row.collected }));
}

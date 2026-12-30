import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import mongoose from 'mongoose';

/**
 * API integration suite (blueprint 17.1). These tests run against the
 * database configured in TEST_MONGODB_URI (or MONGODB_URI) and are SKIPPED
 * when no URI is present, so `npm test` stays green on a clean checkout.
 * Run them locally with:
 *   TEST_MONGODB_URI=mongodb://localhost:27017/prompttoinvoice-test npm test
 */
const DB_URI = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;

const suite = DB_URI ? describe : describe.skip;

suite('invoices API (integration)', () => {
  let app: Express;
  let cookieA: string;
  let cookieB: string;
  let customerIdA: string;
  const stamp = Date.now();
  const emailA = `owner-a-${stamp}@example.test`;
  const emailB = `owner-b-${stamp}@example.test`;

  const register = (email: string) => ({
    name: 'صاحب الحساب',
    email,
    password: 'Password123!',
    businessNameAr: 'شركة النور للاستشارات',
    businessNameEn: 'Al Noor Consulting',
    vatNumber: '300000000000003',
    crNumber: '1010123456',
    addressLine: 'الرياض، طريق الملك فهد',
    city: 'الرياض',
  });

  // Due date far in the future keeps the read-time Overdue derivation out of
  // this flow; overdue behavior has its own dedicated test below.
  const issueBody = { issueDate: '2026-06-15T09:00:00Z', dueDate: '2099-07-15T09:00:00Z' };
  const draftLines = [
    { description: 'استشارة', quantity: 10, unitPrice: 12000, discount: 0, vatRate: 15 },
  ];

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET ||= 'integration-test-secret-0123456789abcdef';
    process.env.PORT ||= '4100';
    const { createApp } = await import('../app');
    app = createApp();

    await mongoose.connect(DB_URI!);
    for (const name of ['users', 'businesses', 'customers', 'products', 'invoices', 'counters']) {
      await mongoose.connection.collection(name).deleteMany({});
    }

    const resA = await request(app).post('/api/auth/register').send(register(emailA));
    cookieA = String(resA.headers['set-cookie']?.[0]).split(';')[0];
    const resB = await request(app).post('/api/auth/register').send(register(emailB));
    cookieB = String(resB.headers['set-cookie']?.[0]).split(';')[0];

    const created = await request(app)
      .post('/api/customers')
      .set('Cookie', cookieA)
      .send({ name: 'شركة الأفق للتجارة', vatNumber: '300000000000003' });
    customerIdA = created.body._id ?? created.body.id;
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  it('rejects unauthenticated access with 401 and the error shape', async () => {
    const res = await request(app).get('/api/invoices');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('validates input and returns field-level errors', async () => {
    const res = await request(app)
      .post('/api/customers')
      .set('Cookie', cookieA)
      .send({ name: 'x', vatNumber: '123' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(Object.keys(res.body.error.fields).length).toBeGreaterThan(0);
  });

  it('isolates tenants: user B never sees user A customers', async () => {
    const listA = await request(app).get('/api/customers').set('Cookie', cookieA);
    const listB = await request(app).get('/api/customers').set('Cookie', cookieB);
    expect(listA.body.total).toBe(1);
    expect(listB.body.total).toBe(0);

    const cross = await request(app).get(`/api/customers/${customerIdA}`).set('Cookie', cookieB);
    expect(cross.status).toBe(404);
  });

  it('blocks deleting a customer that has invoices', async () => {
    const draft = await request(app)
      .post('/api/invoices')
      .set('Cookie', cookieA)
      .send({ customerId: customerIdA, lines: draftLines });
    expect(draft.status).toBe(201);
    expect(draft.body.subtotal).toBe(120000);
    expect(draft.body.vat).toBe(18000);
    expect(draft.body.total).toBe(138000);

    const del = await request(app).delete(`/api/customers/${customerIdA}`).set('Cookie', cookieA);
    expect(del.status).toBe(422);
  });

  it('walks draft -> issue -> pay and locks the issued invoice', async () => {
    const draft = await request(app)
      .post('/api/invoices')
      .set('Cookie', cookieA)
      .send({ customerId: customerIdA, dueDate: '2026-08-01T00:00:00Z', lines: draftLines });
    const id = draft.body.id;

    const issued = await request(app).post(`/api/invoices/${id}/issue`).set('Cookie', cookieA).send(issueBody);
    expect(issued.status).toBe(200);
    expect(issued.body.status).toBe('Issued');
    expect(issued.body.invoiceNumber).toMatch(/^INV-\d{4}-\d{6}$/);
    expect(issued.body.qrPayload).toBeTruthy();
    expect(issued.body.sellerSnapshot.nameAr).toBe('شركة النور للاستشارات');

    // Immutability: editing and deleting an issued invoice are rejected.
    const edit = await request(app)
      .put(`/api/invoices/${id}`)
      .set('Cookie', cookieA)
      .send({ notes: 'تعديل' });
    expect(edit.status).toBe(422);
    const del = await request(app).delete(`/api/invoices/${id}`).set('Cookie', cookieA);
    expect(del.status).toBe(422);

    const paid = await request(app).post(`/api/invoices/${id}/payments`).set('Cookie', cookieA).send({});
    expect(paid.status).toBe(200);
    expect(paid.body.status).toBe('Paid');
  });

  it('allocates gapless, distinct numbers under concurrent issue calls', async () => {
    const mk = () =>
      request(app)
        .post('/api/invoices')
        .set('Cookie', cookieA)
        .send({ customerId: customerIdA, lines: draftLines });
    const d1 = await mk();
    const d2 = await mk();
    const results = await Promise.all([
      request(app).post(`/api/invoices/${d1.body.id}/issue`).set('Cookie', cookieA).send(issueBody),
      request(app).post(`/api/invoices/${d2.body.id}/issue`).set('Cookie', cookieA).send(issueBody),
    ]);
    const numbers = results.map((r) => r.body.invoiceNumber as string).sort();
    expect(results.every((r) => r.status === 200)).toBe(true);
    expect(new Set(numbers).size).toBe(2);
    const seq = numbers.map((n) => Number(n.slice(-6)));
    expect(seq[1] - seq[0]).toBe(1);
  });

  it('cancels an issued invoice only with a reason', async () => {
    const draft = await request(app)
      .post('/api/invoices')
      .set('Cookie', cookieA)
      .send({ customerId: customerIdA, lines: draftLines });
    const issued = await request(app)
      .post(`/api/invoices/${draft.body.id}/issue`)
      .set('Cookie', cookieA)
      .send(issueBody);

    const noReason = await request(app).post(`/api/invoices/${issued.body.id}/cancel`).set('Cookie', cookieA).send({});
    expect(noReason.status).toBe(400);

    const cancelled = await request(app)
      .post(`/api/invoices/${issued.body.id}/cancel`)
      .set('Cookie', cookieA)
      .send({ reason: 'خطأ في بيانات العميل' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe('Cancelled');
    expect(cancelled.body.cancelReason).toBe('خطأ في بيانات العميل');
  });

  it('derives Overdue at read time for issued invoices past due', async () => {
    const draft = await request(app)
      .post('/api/invoices')
      .set('Cookie', cookieA)
      .send({
        customerId: customerIdA,
        dueDate: '2020-01-01T00:00:00Z', // far in the past
        lines: draftLines,
      });
    const issued = await request(app)
      .post(`/api/invoices/${draft.body.id}/issue`)
      .set('Cookie', cookieA)
      .send({ issueDate: '2026-06-15T09:00:00Z', dueDate: '2020-01-01T00:00:00Z' });
    expect(issued.body.status).toBe('Overdue');
    expect(issued.body.baseStatus).toBe('Issued');
    expect(issued.body.isOverdue).toBe(true);
  });

  it('summarizes the dashboard consistently with the seeded lifecycle', async () => {
    const summary = await request(app).get('/api/dashboard/summary').set('Cookie', cookieA);
    expect(summary.status).toBe(200);
    expect(summary.body.counts.Paid).toBe(1);
    expect(summary.body.counts.Cancelled).toBe(1);
    expect(summary.body.counts.Issued).toBeGreaterThanOrEqual(1);
    expect(summary.body.collected).toBe(138000);

    const monthly = await request(app).get('/api/dashboard/monthly').set('Cookie', cookieA);
    expect(monthly.status).toBe(200);
    expect(Array.isArray(monthly.body.items)).toBe(true);
  });

  it('answers the AI seam with a machine-readable 501 contract', async () => {
    const res = await request(app)
      .post('/api/ai/draft-invoice')
      .set('Cookie', cookieA)
      .send({ text: 'فاتورة لشركة الأفق: عشر ساعات استشارة بسعر ١٢٠ ريال' });
    expect(res.status).toBe(501);
    expect(res.body.error.code).toBe('NOT_IMPLEMENTED');

    const bad = await request(app).post('/api/ai/draft-invoice').set('Cookie', cookieA).send({});
    expect(bad.status).toBe(400);
  });
});

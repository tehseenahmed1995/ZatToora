import mongoose from 'mongoose';
import { loadEnv } from '../src/config/env';
import { connectDatabase, disconnectDatabase } from '../src/config/db';
import { Business } from '../src/models/Business';
import { Counter } from '../src/models/Counter';
import { Customer } from '../src/models/Customer';
import { Invoice } from '../src/models/Invoice';
import { Product } from '../src/models/Product';
import { User } from '../src/models/User';
import { hashPassword } from '../src/utils/auth';
import { sarToHalalas } from '../src/utils/money';
import {
  cancelInvoice,
  createDraft,
  issueInvoice,
  recordPayment,
  type AuthUser,
} from '../src/services/invoiceService';

/**
 * Arabic demo seed (Task 15). Everything is created THROUGH THE SERVICE
 * LAYER, so numbering, halala totals and TLV QR payloads come from the same
 * production code paths - never raw inserts. The demo business is wiped and
 * recreated, so the script is safely rerunnable.
 */

const OWNER_EMAIL = 'owner@demo.prompttoinvoice.sa';
const ACCOUNTANT_EMAIL = 'accountant@demo.prompttoinvoice.sa';
const PASSWORD = 'Demo@12345';

const env = loadEnv();

const CUSTOMER_NAMES = [
  'شركة الأفق للتجارة',
  'مؤسسة المدى للتقنية',
  'شركة الواحة للمقاولات',
  'مركز الصفا الطبي',
  'مكتب النخبة للمحاسبة',
  'شركة درة الخليج',
  'مؤسسة رواد التدريب',
  'متجر الياسمين',
];

const PRODUCTS: Array<{ name: string; unitPrice: string; unit: string }> = [
  { name: 'استشارة تقنية', unitPrice: '120.00', unit: 'ساعة' },
  { name: 'تطوير موقع إلكتروني', unitPrice: '3500.00', unit: 'صفحة' },
  { name: 'تصميم هوية بصرية', unitPrice: '4500.00', unit: 'مشروع' },
  { name: 'دعم فني شهري', unitPrice: '800.00', unit: 'شهر' },
  { name: 'تدريب ورشة عمل', unitPrice: '1500.00', unit: 'يوم' },
  { name: 'كتابة محتوى تسويقي', unitPrice: '250.00', unit: 'مقال' },
  { name: 'تركيب شبكة حاسب', unitPrice: '600.00', unit: 'نقطة' },
  { name: 'صيانة سنوية', unitPrice: '2200.00', unit: 'عقد' },
];

const iso = (daysAgo: number): string =>
  new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
const daysFromNow = (days: number): string =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

async function wipeDemoData(): Promise<void> {
  const owner = await User.findOne({ email: OWNER_EMAIL }).select('businessId');
  const accountant = await User.findOne({ email: ACCOUNTANT_EMAIL }).select('businessId');
  const businessId = owner?.businessId ?? accountant?.businessId;
  await User.deleteMany({ email: { $in: [OWNER_EMAIL, ACCOUNTANT_EMAIL] } });
  if (!businessId) return;
  await Promise.all([
    Business.deleteOne({ _id: businessId }),
    Customer.deleteMany({ businessId }),
    Product.deleteMany({ businessId }),
    Invoice.deleteMany({ businessId }),
    Counter.deleteMany({ businessId }),
  ]);
}

async function main(): Promise<void> {
  await connectDatabase(env.MONGODB_URI);
  await wipeDemoData();

  const business = await Business.create({
    ownerId: '000000000000000000000000',
    nameAr: 'شركة النور للاستشارات',
    nameEn: 'Al Noor Consulting',
    vatNumber: '300000000000003',
    crNumber: '1010123456',
    addressLine: 'الرياض، طريق الملك فهد، مبنى 12',
    city: 'الرياض',
    email: 'info@demo.prompttoinvoice.sa',
  });

  const passwordHash = await hashPassword(PASSWORD);
  const owner = await User.create({
    email: OWNER_EMAIL,
    name: 'أحمد النور',
    passwordHash,
    role: 'owner',
    businessId: business.id,
  });
  await User.create({
    email: ACCOUNTANT_EMAIL,
    name: 'نورة المحاسبة',
    passwordHash,
    role: 'accountant',
    businessId: business.id,
  });
  await Business.updateOne({ _id: business.id }, { $set: { ownerId: owner.id } });

  const ownerUser: AuthUser = {
    id: String(owner.id),
    email: OWNER_EMAIL,
    role: 'owner',
    businessId: String(business.id),
  };

  const customers = await Customer.create(
    CUSTOMER_NAMES.map((name, index) => ({
      businessId: business.id,
      name,
      vatNumber: index % 3 === 0 ? '300000000000003' : undefined,
      email: `client${index + 1}@example.sa`,
      phone: `+9665${String(10000000 + index * 137).slice(0, 8)}`,
      address: 'الرياض، حي الملقا',
    })),
  );

  await Product.create(
    PRODUCTS.map((p) => ({
      businessId: business.id,
      name: p.name,
      unitPrice: sarToHalalas(p.unitPrice),
      vatRate: 15,
      unit: p.unit,
    })),
  );

  const customerIds = customers.map((c) => String(c.id));
  const pick = (i: number) => customerIds[i % customerIds.length];
  const linesFor = (i: number) => {
    const a = PRODUCTS[i % PRODUCTS.length];
    const b = PRODUCTS[(i + 3) % PRODUCTS.length];
    return [
      {
        description: a.name,
        quantity: (i % 4) + 1,
        unit: a.unit,
        unitPrice: sarToHalalas(a.unitPrice),
        discount: i % 5 === 0 ? sarToHalalas('100.00') : 0,
        vatRate: 15,
      },
      {
        description: b.name,
        quantity: ((i + 1) % 3) + 1,
        unit: b.unit,
        unitPrice: sarToHalalas(b.unitPrice),
        discount: 0,
        vatRate: 15,
      },
    ];
  };

  let created = 0;
  let issued = 0;
  let paid = 0;
  let cancelled = 0;

  // Spread issues over roughly the last 6 months so the monthly chart has shape.
  const issueAgoDays = [168, 150, 132, 118, 100, 84, 70, 56, 42, 28, 21, 14, 7, 3];

  for (let i = 0; i < issueAgoDays.length; i += 1) {
    const ago = issueAgoDays[i];
    const draft = await createDraft(ownerUser, {
      customerId: pick(i),
      dueDate: daysFromNow(-3), // becomes overdue unless paid below
      lines: linesFor(i),
      notes: 'شكراً لتعاملكم معنا',
    });
    const issuedInvoice = await issueInvoice(ownerUser, draft.id, {
      issueDate: iso(ago),
      dueDate: iso(Math.max(ago - 30, 1)),
    });
    issued += 1;

    if (i % 3 === 0) {
      await recordPayment(ownerUser, issuedInvoice.id, iso(Math.max(ago - 45, 1)));
      paid += 1;
    } else if (i === 5) {
      await cancelInvoice(ownerUser, issuedInvoice.id, 'خطأ في رقم التعريف الضريبي للعميل');
      cancelled += 1;
    } else if (ago > 30) {
      // Old unpaid issued invoices with past due dates surface as Overdue.
    } else {
      await recordPayment(ownerUser, issuedInvoice.id, undefined);
      paid += 1;
    }
  }

  // A few live drafts for the dashboard and the invoice list.
  for (let i = 0; i < 3; i += 1) {
    await createDraft(ownerUser, {
      customerId: pick(i + 2),
      dueDate: daysFromNow(30),
      lines: linesFor(i + 5),
      notes: 'مسودة بانتظار المراجعة',
    });
    created += 1;
  }

  console.log('--- Seed complete ---');
  console.log(`Business: ${business.nameAr} (VAT ${business.vatNumber})`);
  console.log(`Customers: ${CUSTOMER_NAMES.length}, products: ${PRODUCTS.length}`);
  console.log(`Invoices: ${issued} issued (${paid} paid, ${cancelled} cancelled), ${created} drafts`);
  console.log('\nDemo credentials:');
  console.log(`  Owner:      ${OWNER_EMAIL} / ${PASSWORD}`);
  console.log(`  Accountant: ${ACCOUNTANT_EMAIL} / ${PASSWORD}`);

  await disconnectDatabase();
}

main().catch(async (err) => {
  console.error('Seed failed', err);
  await disconnectDatabase();
  process.exit(1);
});

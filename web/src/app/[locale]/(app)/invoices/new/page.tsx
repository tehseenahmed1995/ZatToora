import InvoiceForm from '@/components/invoice/InvoiceForm';
import { serverFetch } from '@/lib/api.server';

interface CustomerRow {
  _id: string;
  name: string;
}

interface ProductRow {
  _id: string;
  name: string;
  unitPrice: number;
  vatRate: number;
  unit?: string;
}

export default async function NewInvoicePage({ params }: { params: { locale: string } }) {
  const { locale } = params;
  const [customers, products] = await Promise.all([
    serverFetch<{ items: CustomerRow[] }>('/customers?page=1&limit=100'),
    serverFetch<{ items: ProductRow[] }>('/products?page=1&limit=100'),
  ]);
  return (
    <InvoiceForm
      locale={locale}
      customers={customers.items.map((customer) => ({ id: customer._id, name: customer.name }))}
      products={products.items.map((product) => ({
        name: product.name,
        unitPrice: product.unitPrice,
        vatRate: product.vatRate,
        unit: product.unit,
      }))}
    />
  );
}

import CustomerForm from '@/components/customers/CustomerForm';
import { serverFetch } from '@/lib/api.server';

interface Customer {
  _id: string;
  name: string;
  vatNumber?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
}

export default async function EditCustomerPage({
  params,
}: {
  params: { locale: string; id: string };
}) {
  const customer = await serverFetch<Customer>(`/customers/${params.id}`);
  return (
    <CustomerForm
      locale={params.locale}
      customerId={customer._id}
      initial={{
        name: customer.name,
        vatNumber: customer.vatNumber ?? '',
        email: customer.email ?? '',
        phone: customer.phone ?? '',
        address: customer.address ?? '',
        notes: customer.notes ?? '',
      }}
    />
  );
}

import CustomerForm from '@/components/customers/CustomerForm';

export default function NewCustomerPage({ params }: { params: { locale: string } }) {
  return <CustomerForm locale={params.locale} />;
}

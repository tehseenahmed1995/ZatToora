import ProductForm from '@/components/products/ProductForm';

export default function NewProductPage({ params }: { params: { locale: string } }) {
  return <ProductForm locale={params.locale} />;
}

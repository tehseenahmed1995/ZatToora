import ProductForm from '@/components/products/ProductForm';
import { serverFetch } from '@/lib/api.server';

interface Product {
  _id: string;
  name: string;
  unitPrice: number;
  vatRate: number;
  unit?: string;
}

export default async function EditProductPage({ params }: { params: { locale: string; id: string } }) {
  const product = await serverFetch<Product>(`/products/${params.id}`);
  return (
    <ProductForm
      locale={params.locale}
      productId={product._id}
      initial={{ name: product.name, unitPrice: product.unitPrice, vatRate: product.vatRate, unit: product.unit }}
    />
  );
}

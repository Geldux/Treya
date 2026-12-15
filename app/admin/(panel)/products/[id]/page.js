import { notFound } from 'next/navigation';
import { listProducts } from '@/app/admin/actions';
import ProductEditor from '@/components/admin/ProductEditor';
export default async function EditProduct({ params }) {
  const { id } = await params;
  const all = await listProducts();
  const p = id === 'new' ? null : all.find((x) => x.id === id);
  if (id !== 'new' && !p) notFound();
  return <ProductEditor product={p} products={all} />;
}

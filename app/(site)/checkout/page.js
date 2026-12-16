import Breadcrumbs from '@/components/Breadcrumbs';
import Checkout from '@/components/Checkout';
export const metadata = { title: 'Checkout', robots: { index: false, follow: false } };
export default function Page() {
  return (<><Breadcrumbs trail={[['Home', '/'], ['Cart', '/cart/'], ['Checkout']]} /><div className="container" style={{ paddingBottom: 56 }}><h1 style={{ fontSize: 36, marginBottom: 18 }}>Checkout</h1><Checkout /></div></>);
}

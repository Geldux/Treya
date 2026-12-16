import Breadcrumbs from '@/components/Breadcrumbs';
import CartView from '@/components/CartView';
export const metadata = { title: 'Cart', robots: { index: false, follow: true } };
export default function Page() {
  return (<><Breadcrumbs trail={[['Home', '/'], ['Cart']]} /><div className="container" style={{ paddingBottom: 48 }}><h1 style={{ fontSize: 36, marginBottom: 18 }}>Your cart</h1><CartView /></div></>);
}

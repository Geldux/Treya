import Breadcrumbs from '@/components/Breadcrumbs';
import { getSite } from '@/lib/server/content';
import { contact } from '@/lib/contact';
export const metadata = { title: 'Contact us', description: 'Get in touch with the Treya team.' };
export default async function ContactPage() {
  const { settings } = await getSite();
  const c = contact(settings);
  return <><Breadcrumbs trail={[[ 'Home', '/' ], ['Contact us']]} /><div className="container prose"><h1>Contact us</h1>{c.emailHref ? <p>For help with products or orders, email <a href={c.emailHref}>{c.email}</a>.</p> : <p>Contact details will be available when the store opens.</p>}</div></>;
}

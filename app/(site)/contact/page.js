import Link from 'next/link';
import Breadcrumbs from '@/components/Breadcrumbs';
import { getSite } from '@/lib/server/content';
import { contact } from '@/lib/contact';
import { pic } from '@/lib/image';
import { paymentsConfigured } from '@/lib/server/payments';

export const metadata = { title: 'Contact us', description: 'Write to Treya about your order, the hair test or any product.', alternates: { canonical: '/contact/' } };

// Contact is by email only. The address comes from Brand and contact in the admin.
export default async function Contact() {
  const { settings, payments } = await getSite();
  const c = contact(settings);
  const orders = paymentsConfigured() || payments?.cod !== false;
  return (
    <>
      <Breadcrumbs trail={[['Home', '/'], ['Contact us']]} />
      <div className="container" style={{ paddingBottom: 40 }}>
        <div className="ask-card">
          <div className="ask-card__text">
            <h1>Contact us</h1>
            <p>Questions about an order, the hair test or a product? Write to us and we will get back to you by email.</p>
            {c.emailHref && <a href={c.emailHref} className="btn btn-dark">Email {c.email}</a>}
            <p style={{ marginTop: 16 }}>
              {orders && <>Looking for an order? <Link href="/order-status/">Find your order</Link>. </>}
              Many answers are in our <Link href="/pages/faq/">FAQs</Link>.
            </p>
            {settings.company && <p style={{ marginTop: 8, fontSize: 14, opacity: 0.8 }}>{settings.company}</p>}
          </div>
          <img {...pic('hair-coach', '(min-width: 900px) 40vw, 92vw', 828)} alt="" loading="lazy" decoding="async" />
        </div>
      </div>
    </>
  );
}

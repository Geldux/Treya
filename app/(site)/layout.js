import { connection } from 'next/server';
import { Providers } from '@/components/Providers';
import Header from '@/components/Header';
import MenuDrawer from '@/components/MenuDrawer';
import CartDrawer from '@/components/CartDrawer';
import StickyCta from '@/components/StickyCta';
import Footer from '@/components/Footer';
import AnnouncementBar from '@/components/AnnouncementBar';
import PreviewBanner from '@/components/PreviewBanner';
import { getSite } from '@/lib/server/content';
import { SITE_URL, INDEXABLE } from '@/lib/site-url';
import { cardProduct } from '@/lib/pricing';
import { paymentsConfigured } from '@/lib/server/payments';

// Pages are built once and kept ready; a save in the admin panel refreshes them at once.
// They also refresh themselves every hour as a safety net. Scheduled offers and promo
// lines don't need this: the browser checks their start and end times.
export const revalidate = 3600;

// Runs before the page is drawn, so a dark mode visitor never sees a white flash. A choice
// made with the header switch wins; otherwise the phone or computer setting is used.
const THEME_SCRIPT = `try{var t=localStorage.getItem('treya-theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',t==='dark'?'#0f1510':'#FFFAEE')}catch(e){}`;

export async function generateMetadata() {
  const { settings } = await getSite();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: settings.seoTitle, template: `%s | ${settings.brandName}` },
    description: settings.seoDescription,
    applicationName: settings.brandName,
    formatDetection: { telephone: false, email: false, address: false },
    robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: 'website',
      siteName: settings.brandName,
      locale: 'en_IN',
      title: settings.seoTitle,
      description: settings.seoDescription,
      images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: settings.brandName }],
    },
    twitter: { card: 'summary_large_image', title: settings.seoTitle, description: settings.seoDescription, images: ['/og-image.jpg'] },
  };
}

export default async function SiteLayout({ children }) {
  // A prebuilt release must read actual DB/keys on the first visit, not show build-time defaults.
  if (process.env.TREYA_STANDALONE === '1') await connection();
  const site = await getSite();
  const shared = {
    settings: site.settings,
    navigation: site.navigation,
    publishedPages: site.pages.list.filter((p) => !p.isDraft || site.preview).map((p) => p.slug),
    products: site.products.map(cardProduct),
    payments: site.payments,
    tax: { enabled: Boolean(site.tax?.enabled), pricesIncludeTax: site.tax?.pricesIncludeTax !== false, defaultRate: site.tax?.defaultRate, shippingRate: site.tax?.shippingRate, state: site.tax?.state || '' },
    paymentsReady: paymentsConfigured(),
    offers: site.offers,
    hasCoupons: site.hasCoupons,
    coupons: site.coupons || [],
  };
  return (
    <Providers site={shared}>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <a href="#main" className="skip-link">Skip to content</a>
      {site.preview && <PreviewBanner />}
      <AnnouncementBar data={site.announcement} />
      <Header />
      <MenuDrawer />
      <CartDrawer />
      <main id="main">{children}</main>
      <Footer />
      <StickyCta />
    </Providers>
  );
}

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

// Pages are built once and kept ready; a save in the admin panel refreshes them at once,
// and every page also refreshes itself at least every 5 minutes (for scheduled offers).
export const revalidate = 300;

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
  const site = await getSite();
  const shared = {
    settings: site.settings,
    navigation: site.navigation,
    products: site.products,
    offers: site.offers,
    hasCoupons: site.hasCoupons,
  };
  return (
    <Providers site={shared}>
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

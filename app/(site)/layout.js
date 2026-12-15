import { Providers } from '@/components/Providers';
import Header from '@/components/Header';
import MenuDrawer from '@/components/MenuDrawer';
import CartDrawer from '@/components/CartDrawer';
import StickyCta from '@/components/StickyCta';
import Footer from '@/components/Footer';
import AnnouncementBar from '@/components/AnnouncementBar';
import PreviewBanner from '@/components/PreviewBanner';
import { getSite } from '@/lib/server/content';

// Pages are built once and kept ready; a save in the admin panel refreshes them at once,
// and every page also refreshes itself at least every 5 minutes (for scheduled offers).
export const revalidate = 300;

export async function generateMetadata() {
  const { settings } = await getSite();
  return {
    title: { default: settings.seoTitle, template: `%s | ${settings.brandName}` },
    description: settings.seoDescription,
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

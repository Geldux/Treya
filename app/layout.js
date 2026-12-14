import { Nunito_Sans } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import AppBanner from '@/components/AppBanner';
import Header from '@/components/Header';
import MenuDrawer from '@/components/MenuDrawer';
import CartDrawer from '@/components/CartDrawer';
import StickyCta from '@/components/StickyCta';
import Footer from '@/components/Footer';

const nunito = Nunito_Sans({ subsets: ['latin'], weight: ['400', '600', '700', '800', '900'], variable: '--font-nunito', display: 'swap' });

export const metadata = {
  title: { default: 'Treya | Hair care made for you', template: '%s | Treya' },
  description: 'Take the free Treya hair test and get a hair care plan, diet guidance and coach support made for you.',
  icons: { icon: '/images/treya-logo-full.webp' },
};
export const viewport = { themeColor: '#3d3d3d', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${nunito.variable} no-js`}>
      <body>
        <Providers>
          <a href="#main" className="skip-link">Skip to content</a>
          <AppBanner />
          <Header />
          <MenuDrawer />
          <CartDrawer />
          <main id="main">{children}</main>
          <Footer />
          <StickyCta />
        </Providers>
      </body>
    </html>
  );
}

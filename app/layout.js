import { Fraunces, Manrope } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import Header from '@/components/Header';
import MenuDrawer from '@/components/MenuDrawer';
import CartDrawer from '@/components/CartDrawer';
import StickyCta from '@/components/StickyCta';
import Footer from '@/components/Footer';

const manrope = Manrope({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-manrope', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-fraunces', display: 'swap' });

export const metadata = {
  title: { default: 'Treya | Hair care made for you', template: '%s | Treya' },
  description: 'Take the free Treya hair test and get a hair care plan, diet guidance and coach support made for you.',
};
export const viewport = { themeColor: '#FFFAEE', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${manrope.variable} ${fraunces.variable} no-js`}>
      <body>
        <Providers>
          <a href="#main" className="skip-link">Skip to content</a>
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

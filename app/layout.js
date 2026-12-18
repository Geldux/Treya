import { Fraunces, Manrope } from 'next/font/google';
import './globals.css';

const manrope = Manrope({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-manrope', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-fraunces', display: 'swap' });

export const viewport = { themeColor: '#FFFAEE', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// The store can be light or dark (see the theme switch in the header). The admin is always light.

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${manrope.variable} ${fraunces.variable} no-js`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

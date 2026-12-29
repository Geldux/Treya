import { withBotId } from 'botid/next/config';

/** @type {import('next').NextConfig} */
const dev = process.env.NODE_ENV !== 'production';
// Preview links on Vercel show the Vercel toolbar; the live site does not need it.
const toolbar = process.env.VERCEL_ENV === 'preview' ? ' https://vercel.live https://*.vercel.live' : '';
const blob = 'https://*.public.blob.vercel-storage.com';
// Built for a plain Node.js server (npm run build:node sets BUILD_STANDALONE=1).
const nodeServer = process.env.BUILD_STANDALONE === '1';
const siteHost = (() => { try { return new URL(process.env.NEXT_PUBLIC_SITE_URL || '').hostname.replace(/^www\./, ''); } catch { return ''; } })();
// Turnstile, the admin sign in bot check off Vercel, loads from Cloudflare when its key is set.
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? ' https://challenges.cloudflare.com' : '';
// Razorpay's checkout window (loaded only on the checkout page) and its payment pages.
const rzp = 'https://checkout.razorpay.com';
const rzpAll = 'https://*.razorpay.com';

// Only this site may run code, load styles, fonts and photos, or receive form posts.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''} ${rzp}${toolbar}${turnstile}`,
  `style-src 'self' 'unsafe-inline'${toolbar}`,
  `img-src 'self' data: blob: ${blob} ${rzpAll}${toolbar} https://vercel.com`,
  `font-src 'self' data:${toolbar}`,
  `connect-src 'self' ${rzpAll}${toolbar}${toolbar ? ' wss://ws-us3.pusher.com' : ''}${turnstile}`,
  `frame-src 'self' ${rzpAll}${toolbar}${turnstile}`,
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
  ...(process.env.VERCEL || nodeServer ? ['upgrade-insecure-requests'] : []),
].join('; ');

const security = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(self "https://api.razorpay.com" "https://checkout.razorpay.com"), usb=(), interest-cohort=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  // Some banks and UPI apps open a pop-up window during payment that must be able to report back.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
];

const nextConfig = {
  // On a plain Node.js server the build is a self-contained folder (.next/standalone) that is
  // copied to the host and started with `node server.js`.
  ...(nodeServer ? { output: 'standalone' } : {}),
  trailingSlash: true,
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  // Photos are resized to the width each screen needs. Keep these lists short: every
  // width counts towards the free plan's image allowance. lib/image.js uses the same values.
  images: {
    formats: ['image/webp'],
    deviceSizes: [480, 640, 828, 1080, 1440, 1920],
    imageSizes: [96, 160, 256, 384],
    qualities: [75],
    minimumCacheTTL: 2678400,
    remotePatterns: [{ protocol: 'https', hostname: '*.public.blob.vercel-storage.com', pathname: '/treya-media/**' }],
  },
  // Forms post only from the site's own address. Behind a host's proxy the address the server
  // sees can differ from the public one, so the public address is allowed by name as well.
  experimental: { serverActions: { bodySizeLimit: '4mb', ...(siteHost ? { allowedOrigins: [siteHost, `www.${siteHost}`] } : {}) } },
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/images/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};

// Vercel's bot check is only wired in on Vercel; elsewhere Turnstile is used when its keys are set.
export default process.env.VERCEL ? withBotId(nextConfig) : nextConfig;

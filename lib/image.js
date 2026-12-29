import { localMedia } from './media-path.mjs';
import { img } from './media';

// Responsive photos. Every photo is served through the hosting's image service in the
// width the screen needs (a phone gets a small file, a big screen a large one).
// The widths and quality must match `images` in next.config.mjs.
export const WIDTHS = [96, 160, 256, 384, 480, 640, 828, 1080, 1440, 1920];
const Q = 75;

const optimizable = (src) => src && (src.startsWith('/images/') || localMedia(src) || /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/treya-media\//i.test(src));
const url = (src, w) => `/_next/image/?url=${encodeURIComponent(src)}&w=${w}&q=${Q}`;

// pic('product-shampoo', '(min-width: 900px) 25vw, 45vw', 828) -> { src, srcSet, sizes }
export function pic(value, sizes = '100vw', max = 1920) {
  const src = img(value);
  if (!optimizable(src)) return { src };
  const ws = WIDTHS.filter((w) => w <= max);
  return { src: url(src, ws[ws.length - 1]), srcSet: ws.map((w) => `${url(src, w)} ${w}w`).join(', '), sizes };
}

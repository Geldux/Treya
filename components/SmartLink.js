import Link from 'next/link';
import { safeHref, isExternal } from '@/lib/links';

// A link that only goes to safe places. Internal pages use client navigation;
// web, email and phone links are plain anchors. A bad or empty link renders as text.
export default function SmartLink({ href, children, ...rest }) {
  const h = safeHref(href);
  if (!h) return rest.className?.includes('btn') ? null : <span {...rest}>{children}</span>;
  if (isExternal(h)) return <a href={h} {...(h.startsWith('https:') ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>{children}</a>;
  return <Link href={h} {...rest}>{children}</Link>;
}

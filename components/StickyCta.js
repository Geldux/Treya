'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function StickyCta() {
  const path = usePathname();
  const [show, setShow] = useState(false);
  const hidden = path.startsWith('/hair-test') || path.startsWith('/cart') || path.startsWith('/products');
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 380);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (hidden) return null;
  return (
    <div className={`sticky-cta${show ? ' is-visible' : ''}`}>
      <Link href="/hair-test/" className="btn btn-primary" tabIndex={show ? 0 : -1}>Take the hair test</Link>
    </div>
  );
}

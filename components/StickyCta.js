'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import SmartLink from './SmartLink';
import { useSite } from './Providers';

export default function StickyCta() {
  const path = usePathname();
  const { navigation } = useSite();
  const b = navigation.stickyButton || {};
  const [show, setShow] = useState(false);
  const hidden = !b.show || !b.label || path.startsWith('/hair-test') || path.startsWith('/cart') || path.startsWith('/checkout') || path.startsWith('/products');
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 380);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (hidden) return null;
  return (
    <div className={`sticky-cta${show ? ' is-visible' : ''}`}>
      <SmartLink href={b.link} className="btn btn-primary" tabIndex={show ? 0 : -1}>{b.label}</SmartLink>
    </div>
  );
}

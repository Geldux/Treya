'use client';
import { useEffect, useState } from 'react';
import Icon from './Icons';
import { site } from '@/lib/site';

export default function AppBanner() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => { if (sessionStorage.getItem('treya-banner-closed')) setHidden(true); }, []);
  if (hidden) return null;
  return (
    <div className="app-banner">
      <div className="app-banner__inner">
        <button className="app-banner__close" aria-label="Close app banner" onClick={() => { sessionStorage.setItem('treya-banner-closed', '1'); setHidden(true); }}>
          <Icon name="close" size={16} />
        </button>
        <span className="app-banner__icon" aria-hidden="true">T</span>
        <div className="app-banner__text">
          <strong>Your hair plan, diet tips and coach chat in one app</strong>
          <span><span className="stars" style={{ fontSize: 11 }}>★★★★★</span> Coming soon on Android and iOS</span>
        </div>
        <a className="app-banner__cta" href={site.playStoreHref}>GET APP</a>
      </div>
    </div>
  );
}

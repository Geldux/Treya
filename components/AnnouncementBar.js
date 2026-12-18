'use client';
import { useEffect, useState } from 'react';
import SmartLink from './SmartLink';
import Icon from './Icons';

const live = (m, now) => m.on && m.text && (!m.startsAt || new Date(m.startsAt).getTime() <= now) && (!m.endsAt || new Date(m.endsAt).getTime() > now);

// The promotional line at the very top of every page. Several messages take turns.
export default function AnnouncementBar({ data }) {
  const all = (data?.messages || []).filter((m) => m.on && m.text);
  const [now, setNow] = useState(null);
  const [i, setI] = useState(0);
  const [closed, setClosed] = useState(false);
  useEffect(() => {
    setNow(Date.now());
    try { if (sessionStorage.getItem('treya-bar-closed') === JSON.stringify(all.map((m) => m.text))) setClosed(true); } catch {}
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const msgs = all.filter((m) => live(m, now ?? Date.now()));
  useEffect(() => {
    if (msgs.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % msgs.length), 5000);
    return () => clearInterval(t);
  }, [msgs.length]);
  if (!msgs.length || closed) return null;
  // One moving line with every message, when the admin picks it.
  if (data.scroll) {
    const style = msgs[0].style || 'forest';
    const row = (hidden) => msgs.map((x, k) => <span key={`${hidden ? 'b' : 'a'}${k}`} aria-hidden={hidden || undefined}>{x.text}</span>);
    return (
      <div className={`announce announce--${style} announce--scroll`} role="region" aria-label="Announcement" style={{ '--announce-time': `${Math.max(16, msgs.length * 9)}s` }}>
        <div className="announce__track">{row(false)}{row(true)}{msgs.length < 3 && <>{row(true)}{row(true)}</>}</div>
      </div>
    );
  }
  const m = msgs[i % msgs.length];
  return (
    <div className={`announce announce--${m.style || 'forest'}`} role="region" aria-label="Announcement">
      <p aria-live="polite">
        <span>{m.text}</span>
        {m.linkLabel && m.link && <SmartLink href={m.link} className="announce__link">{m.linkLabel}</SmartLink>}
      </p>
      {data.dismissible && (
        <button className="announce__close" aria-label="Close announcement" onClick={() => {
          setClosed(true);
          try { sessionStorage.setItem('treya-bar-closed', JSON.stringify(all.map((x) => x.text))); } catch {}
        }}><Icon name="close" size={16} /></button>
      )}
    </div>
  );
}

'use client';
import { useEffect, useRef } from 'react';

// Cloudflare Turnstile: an invisible check that the person signing in is not a script.
// Most people never see it; a few get one tap. It adds a hidden "cf-turnstile-response"
// field to the form it sits in. Shown only when a Turnstile site key is set.
const KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';
const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let loading;
function loadScript() {
  if (typeof window === 'undefined') return Promise.reject();
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SRC; s.async = true; s.defer = true;
      s.onload = () => resolve(window.turnstile);
      s.onerror = () => { loading = undefined; reject(new Error('Turnstile did not load')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

// resetKey: pass the form's last result, so a new token is fetched after every try
// (each token works once).
export default function Turnstile({ resetKey }) {
  const box = useRef(null);
  const id = useRef(null);
  useEffect(() => {
    if (!KEY) return undefined;
    let gone = false;
    loadScript().then((t) => {
      if (gone || !box.current || id.current !== null) return;
      id.current = t.render(box.current, { sitekey: KEY, appearance: 'interaction-only', theme: 'light', action: 'admin' });
    }).catch(() => {});
    return () => {
      gone = true;
      if (id.current !== null && window.turnstile) window.turnstile.remove(id.current);
      id.current = null;
    };
  }, []);
  useEffect(() => {
    if (resetKey && id.current !== null && window.turnstile) window.turnstile.reset(id.current);
  }, [resetKey]);
  if (!KEY) return null;
  return <div ref={box} className="a-turnstile" />;
}

'use client';
import Icon from './Icons';

// Switches between light and dark. The choice is kept on this device; until the visitor
// picks one, the site follows the phone or computer setting.
export default function ThemeToggle() {
  const flip = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem('treya-theme', next); } catch {}
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#0f1510' : '#FFFAEE');
  };
  return (
    <button className="icon-btn theme-toggle" type="button" onClick={flip} aria-label="Switch between light and dark mode" title="Light or dark mode">
      <Icon name="moon" className="ico-moon" />
      <Icon name="sun" className="ico-sun" />
    </button>
  );
}

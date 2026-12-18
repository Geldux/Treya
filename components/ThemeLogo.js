import { pic } from '@/lib/image';

// The header logo, with its light-lettering twin for dark mode. The built-in Treya logo has
// one; an uploaded logo uses the admin's "dark mode" logo, or sits on a cream plate.
export function darkLogo(settings) {
  if (settings.logoDark) return settings.logoDark;
  return settings.logo === 'treya-logo-mark' ? 'treya-logo-mark-dark' : '';
}

export default function ThemeLogo({ settings, sizes, max = 256, priority }) {
  const dark = darkLogo(settings);
  const common = { alt: settings.brandName, width: '640', height: '345', ...(priority ? { fetchPriority: 'high' } : {}) };
  if (!dark) return <img {...pic(settings.logo, sizes, max)} {...common} className="logo-plate" />;
  return (
    <>
      <img {...pic(settings.logo, sizes, max)} {...common} className="logo-light" />
      <img {...pic(dark, sizes, max)} {...common} alt="" aria-hidden="true" className="logo-dark" />
    </>
  );
}

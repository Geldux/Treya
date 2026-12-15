'use client';
import { useSite } from './Providers';
export default function Sample({ show = true }) {
  const { settings } = useSite();
  if (!settings.showSampleBadges || !show) return null;
  return <span className="sample" title="Placeholder, replace before launch">Sample</span>;
}

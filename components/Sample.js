import { SHOW_SAMPLE_BADGES } from '@/lib/site';
export default function Sample({ show = true }) {
  if (!SHOW_SAMPLE_BADGES || !show) return null;
  return <span className="sample" title="Placeholder, replace before launch">Sample</span>;
}

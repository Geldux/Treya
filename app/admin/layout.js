import './admin.css';
export const metadata = { title: 'Treya admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
// The admin is always light, even when the visitor's store was in dark mode.
const LIGHT = "document.documentElement.removeAttribute('data-theme')";
export default function AdminRoot({ children }) { return <div className="a-root"><script dangerouslySetInnerHTML={{ __html: LIGHT }} />{children}</div>; }

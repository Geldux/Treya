import './admin.css';
export const metadata = { title: 'Treya admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';
export default function AdminRoot({ children }) { return <div className="a-root">{children}</div>; }

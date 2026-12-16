import Link from 'next/link';
export const metadata = { title: 'Page not found', robots: { index: false, follow: true } };
export default function NotFound() {
  return <div className="container center" style={{ padding: '80px 20px', display: 'grid', gap: 16, justifyItems: 'center' }}><h1>Page not found</h1><p>The page you are looking for has moved or does not exist.</p><Link href="/" className="btn btn-dark">Back to home</Link></div>;
}

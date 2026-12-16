'use client';
import { useEffect } from 'react';
import Link from 'next/link';

// Shown inside the normal header and footer if a page fails to load.
export default function SiteError({ error, reset }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="container center" style={{ padding: '80px 20px', display: 'grid', gap: 16, justifyItems: 'center' }}>
      <h1>Something went wrong</h1>
      <p>This page didn’t load properly. Please try again in a moment.</p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <button className="btn btn-dark" onClick={() => reset()}>Try again</button>
        <Link href="/" className="btn btn-outline">Back to home</Link>
      </div>
    </div>
  );
}

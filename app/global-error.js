'use client';

// Last resort if even the page frame fails. Kept self-contained: no site styles or fonts.
export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#FFFAEE', color: '#1d2b18', fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Something went wrong</h1>
          <p style={{ margin: '0 0 20px' }}>Please try again in a moment.</p>
          <button onClick={() => reset()} style={{ background: '#15400b', color: '#fff', border: 0, borderRadius: 999, padding: '12px 24px', fontSize: 16, cursor: 'pointer' }}>Try again</button>
          {' '}
          <a href="/" style={{ color: '#15400b', marginLeft: 12 }}>Home</a>
        </div>
      </body>
    </html>
  );
}

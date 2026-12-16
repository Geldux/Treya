'use client';
import { useEffect } from 'react';

export default function AdminError({ error, reset }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="a-auth">
      <div className="a-card">
        <h1>Something went wrong</h1>
        <p>This screen didn’t load. Your saved work is safe. Please try again.</p>
        <button className="a-btn a-btn--primary a-btn--block" onClick={() => reset()}>Try again</button>
      </div>
    </div>
  );
}

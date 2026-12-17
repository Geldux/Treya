'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Reloads the page data every few seconds for a short while (used while a payment confirms).
export default function AutoRefresh({ seconds = 4, times = 15 }) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => { n += 1; router.refresh(); if (n >= times) clearInterval(id); }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds, times]);
  return null;
}

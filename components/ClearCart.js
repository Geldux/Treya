'use client';
import { useEffect } from 'react';
import { useStore } from './Providers';
// Empties the cart once an order has been placed.
export default function ClearCart() {
  const { clear, setCoupon } = useStore();
  useEffect(() => { clear(); setCoupon(null); }, [clear, setCoupon]);
  return null;
}

import Link from 'next/link';
export const metadata = { title: 'Payment not completed', robots: { index: false, follow: false } };
export default function Failed() {
  return (
    <div className="container co-done">
      <h1>Payment not completed</h1>
      <p>Your payment did not go through, so no order was placed. If money left your account, it is usually returned by your bank within 5 to 7 working days.</p>
      <div className="co-actions"><Link href="/checkout/" className="btn btn-primary">Try again</Link><Link href="/cart/" className="btn btn-outline">Back to cart</Link></div>
    </div>
  );
}

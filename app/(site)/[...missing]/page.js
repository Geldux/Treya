import { notFound } from 'next/navigation';
// Any address that matches nothing shows the site's own "page not found" inside the normal layout.
export default function Missing() { notFound(); }

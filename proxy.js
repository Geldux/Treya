import { NextResponse } from 'next/server';

// Passes the page address to the admin layout (used to send someone with a temporary
// password straight to the change-password screen). Sign in itself is checked on the
// server inside every admin page and every save.
export function proxy(request) {
  const h = new Headers(request.headers);
  h.set('x-treya-path', request.nextUrl.pathname);
  return NextResponse.next({ request: { headers: h } });
}
export const config = { matcher: ['/admin/:path*'] };

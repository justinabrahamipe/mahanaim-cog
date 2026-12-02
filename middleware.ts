import { NextResponse, type NextRequest } from 'next/server';
import { features } from '@/config/features';

// Must match SESSION_COOKIE in src/lib/auth.ts (not imported: that file is Node-only).
const SESSION_COOKIE = 'mcog_admin';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin area: send visitors without a session cookie straight to the login page.
  // This is only a fast first gate; every admin page and action verifies the
  // signed session itself (src/lib/auth.ts).
  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    if (!request.cookies.has(SESSION_COOKIE)) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
    return NextResponse.next();
  }

  // Sections switched off in src/config/features.ts answer with a real 404.
  // Calling notFound() inside those pages isn't enough on its own: Next prerenders
  // them and serves the not-found screen with a 200 status, which search engines
  // can index as an empty page. Rewriting to a path that doesn't exist gives a true 404.
  const isMagazine = pathname === '/youth/magazine' || pathname.startsWith('/youth/magazine/');
  const isReels = pathname === '/youth';
  if ((isMagazine && !features.magazine) || (isReels && !features.youthReels)) {
    return NextResponse.rewrite(new URL('/__not-launched__', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/youth', '/youth/:path*', '/admin', '/admin/:path*'],
};

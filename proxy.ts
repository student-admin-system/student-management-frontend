import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname === '/landing' ||
    pathname === '/demo' ||
    pathname === '/parent' ||
    pathname.startsWith('/parent/')
  ) {
    return NextResponse.next();
  }

  // Allow static files, Next internals, api proxies, and public assets
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get('token')?.value;
  const platformToken = request.cookies.get('platformToken')?.value;
  const isPlatformRoute = pathname === '/super-admin' || pathname.startsWith('/super-admin/');

  if (isPlatformRoute) {
    if (pathname === '/super-admin/login') {
      if (platformToken) return NextResponse.redirect(new URL('/super-admin', request.url));
      if (token) return NextResponse.redirect(new URL('/', request.url));
      return NextResponse.next();
    }
    if (token && !platformToken) return NextResponse.redirect(new URL('/', request.url));
    if (!platformToken) return NextResponse.redirect(new URL('/super-admin/login', request.url));
    return NextResponse.next();
  }

  if (platformToken && !token) return NextResponse.redirect(new URL('/super-admin', request.url));

  // Login page access
  if (pathname === '/login') {
    // If already has token cookie, redirect to home
    if (token) {
      return NextResponse.redirect(new URL('/', request.url));
    }
    if (platformToken) return NextResponse.redirect(new URL('/super-admin', request.url));
    return NextResponse.next();
  }

  // All other pages strictly require authentication
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};

export default proxy;

'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { usePlatformAuth } from '@/lib/platform-auth';
import { ScreenLoadingSkeleton } from '@/components/LoadingSkeleton';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const { user: platformUser, loading: platformLoading } = usePlatformAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublicRoute =
    pathname === '/login' ||
    pathname === '/landing' ||
    pathname === '/demo' ||
    pathname === '/parent' ||
    pathname.startsWith('/parent/');
  const isPlatformRoute = pathname.startsWith('/super-admin');

  useEffect(() => {
    if (pathname === '/super-admin/login' && platformUser) router.replace('/super-admin');
    else if (isPlatformRoute && pathname !== '/super-admin/login' && !platformLoading && !platformUser) router.replace('/super-admin/login');
    else if (isPlatformRoute && user) router.replace('/');
    else if (!isPlatformRoute && platformUser && !isPublicRoute) router.replace('/super-admin');
    else if (!isLoading && !user && !isPublicRoute && !isPlatformRoute) {
      router.replace('/login');
    }
  }, [isLoading, user, isPublicRoute, isPlatformRoute, platformLoading, platformUser, pathname, router]);

  // Public routes render without requiring an authenticated user.
  if (isPublicRoute) {
    return <>{children}</>;
  }

  if (isPlatformRoute) {
    if (pathname === '/super-admin/login') return platformUser ? <div className="p-12 text-center" role="status">بنحوّلك...</div> : <>{children}</>;
    if (platformLoading || !platformUser || user) return <ScreenLoadingSkeleton label="بنتأكد من صلاحيات مدير المنصة..." />;
    return <>{children}</>;
  }

  // While verifying authentication or if unauthenticated, show clean loading state and NEVER leak children/API calls
  if (isLoading || !user || platformUser) {
    return <ScreenLoadingSkeleton label="بنتأكد من صلاحياتك..." />;
  }

  // Authenticated: render protected page content
  return <>{children}</>;
}

'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { usePlatformAuth } from '@/lib/platform-auth';

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const { user: platformUser, loading: platformLoading } = usePlatformAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isPublicRoute = pathname === '/login' || pathname === '/parent' || pathname.startsWith('/parent/');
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
    if (pathname === '/super-admin/login') return platformUser ? <div className="p-12 text-center">جاري التحويل...</div> : <>{children}</>;
    if (platformLoading || !platformUser || user) return <div className="min-h-[60vh] flex items-center justify-center">جاري التحقق من صلاحيات مدير المنصة...</div>;
    return <>{children}</>;
  }

  // While verifying authentication or if unauthenticated, show clean loading state and NEVER leak children/API calls
  if (isLoading || !user || platformUser) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center space-y-4">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-medium text-gray-500">جاري التحقق من الصلاحيات...</p>
      </div>
    );
  }

  // Authenticated: render protected page content
  return <>{children}</>;
}

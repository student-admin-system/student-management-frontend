import type { Metadata, Viewport } from 'next';
import { Cairo } from 'next/font/google';
import { Suspense } from 'react';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
import { Navbar } from '@/components/Navbar';
import { AuthGuard } from '@/components/AuthGuard';
import { PlatformAuthProvider } from '@/lib/platform-auth';
import { ScreenLoadingSkeleton } from '@/components/LoadingSkeleton';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-cairo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'طلّابي',
  applicationName: 'طلّابي',
  description: 'طلّابي - إدارة الطلاب والحضور والاشتراكات والدرجات',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'طلّابي',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [{ url: '/favicon.ico', sizes: 'any', type: 'image/x-icon' }],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#1d4ed8',
  colorScheme: 'light',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" className={cairo.variable}>
      <body className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col selection:bg-blue-600 selection:text-white">
        <PlatformAuthProvider><AuthProvider>
          <Suspense fallback={<div className="h-16 border-b border-gray-200 bg-white" aria-hidden="true" />}>
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Suspense fallback={<ScreenLoadingSkeleton />}>
              <AuthGuard>
                {children}
              </AuthGuard>
            </Suspense>
          </main>
        </AuthProvider></PlatformAuthProvider>
      </body>
    </html>
  );
}

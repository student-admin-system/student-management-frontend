'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { formatEGP } from '@/lib/format';
import { Alert } from '@/components/Alert';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import {
  CalendarCheck,
  CreditCard,
  Banknote,
  UserPlus,
  Users,
  FileBarChart,
  ArrowUpLeft,
  ClipboardList,
  Copy,
  ExternalLink,
  Share2,
} from 'lucide-react';

interface DashboardStats {
  businessName?: string;
  tenantSlug?: string;
  todayAttendanceCount?: number;
  attendanceTodayCount?: number;
  totalOutstandingBalance?: string | number;
  totalOutstanding?: string | number;
  todayCollectionsAmount?: string | number;
  todayCollections?: string | number;
}

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const { isLoading: isAuthLoading } = useProtected();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [portalNotice, setPortalNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await api.get<DashboardStats>('/dashboard');
        setStats(data);
      } catch (err: any) {
        setError(getArabicErrorMessage(err, 'مش قادرين نحمّل بيانات لوحة التحكم'));
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  if (isAuthLoading || !user) {
    return (
      <div className="space-y-4 py-4" role="status" aria-label="بنجهّز لوحة التحكم...">
        <span className="sr-only">بنجهّز لوحة التحكم...</span>
        <SkeletonBlock className="h-32 w-full rounded-3xl" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => <SkeletonBlock key={index} className="h-28 w-full rounded-2xl" />)}
        </div>
      </div>
    );
  }

  const displayName = isAdmin ? (stats?.businessName || user.name) : user.name;
  const portalUrl = stats?.tenantSlug && typeof window !== 'undefined'
    ? `${window.location.origin}/parent/${encodeURIComponent(stats.tenantSlug)}`
    : '';

  const copyPortalUrl = async () => {
    if (!portalUrl) return;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setPortalNotice('اتنسخ رابط بوابة ولي الأمر.');
    } catch {
      setPortalNotice('مش قادرين ننسخ الرابط تلقائيًا. افتح البوابة وانسخه من شريط العنوان.');
    }
  };

  const sharePortalUrl = async () => {
    if (!portalUrl) return;
    if (navigator.share) {
      try { await navigator.share({ title: `بوابة ${displayName}`, url: portalUrl }); }
      catch { /* A dismissed share sheet is not an error. */ }
    } else {
      await copyPortalUrl();
    }
  };

  return (
      <div className="space-y-6 animate-in fade-in duration-300 overflow-x-hidden">
      {/* Welcome header */}
      <div className="bg-gradient-to-l from-blue-700 via-blue-600 to-indigo-700 rounded-3xl p-5 sm:p-7 text-white shadow-lg shadow-blue-500/10 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <span className="inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-semibold backdrop-blur-xs mb-3">
            {isAdmin ? 'حساب مدير النظام' : 'حساب مساعد'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight break-words">
            أهلاً يا {displayName}
          </h1>
          <p className="mt-2 text-blue-100 text-sm max-w-xl">
            تابع الطلاب والحضور والمدفوعات والمبالغ المستحقة من مكان واحد.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 min-w-0">
          <Link
            href="/attendance"
            className="flex min-h-11 min-w-0 flex-1 sm:flex-none items-center justify-center gap-2 bg-white text-blue-700 hover:bg-blue-50 active:bg-blue-100 font-bold px-4 sm:px-5 py-3 rounded-2xl shadow-md transition-colors text-sm"
          >
            <CalendarCheck className="w-5 h-5 text-blue-600" />
            <span>تسجيل حضور</span>
          </Link>
          <Link
            href="/payments"
            className="flex min-h-11 min-w-0 flex-1 sm:flex-none items-center justify-center gap-2 bg-blue-800/80 hover:bg-blue-800 active:bg-blue-950 text-white font-bold px-4 sm:px-5 py-3 rounded-2xl border border-white/20 transition-colors text-sm"
          >
            <CreditCard className="w-5 h-5" />
            <span>تسجيل مدفوعات</span>
          </Link>
        </div>
      </div>

      {portalUrl && (
        <div role="group" aria-label="رابط بوابة ولي الأمر" className="flex min-w-0 flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3">
          <div className="flex min-w-0 items-center gap-2 text-sm text-gray-600">
            <span className="font-semibold">بوابة ولي الأمر</span>
            {portalNotice && <span className="truncate text-xs text-emerald-700" role="status">{portalNotice}</span>}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <a href={portalUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-50 active:bg-blue-100">
              <ExternalLink className="h-4 w-4" /> فتح
            </a>
            <button type="button" onClick={copyPortalUrl} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-50 active:bg-blue-100">
              <Copy className="h-4 w-4" /> نسخ الرابط
            </button>
            <button type="button" onClick={sharePortalUrl} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-blue-700 transition-colors hover:bg-blue-50 active:bg-blue-100">
              <Share2 className="h-4 w-4" /> مشاركة
            </button>
          </div>
        </div>
      )}

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* KPI Cards */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {Array.from({ length: isAdmin ? 3 : 2 }, (_, i) => (
            <div key={i} className="space-y-3 rounded-2xl border border-gray-100 bg-white p-5 shadow-xs">
              <SkeletonBlock className="h-4 w-28" />
              <SkeletonBlock className="h-8 w-32" />
              <SkeletonBlock className="h-3 w-16" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Today's Attendance */}
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-medium text-sm">
                إجمالي حضور اليوم
              </span>
              <div className="p-3 bg-blue-50 text-blue-600 rounded-2xl">
                <CalendarCheck className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-3xl font-extrabold text-gray-900">
                  {stats?.todayAttendanceCount ?? stats?.attendanceTodayCount ?? 0}
                </span>
                <span className="text-xs text-gray-500 mr-1.5">طالب</span>
              </div>
              <Link href="/reports/attendance" className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-0.5">
                <span>تقرير</span><ArrowUpLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Today's Collections */}
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="text-gray-500 font-medium text-sm">
                تحصيلات اليوم
              </span>
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl">
                <Banknote className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-extrabold text-gray-900 font-mono">
                  {formatEGP(stats?.todayCollectionsAmount ?? stats?.todayCollections ?? 0)}
                </span>
              </div>
              <Link
                href="/reports/collections"
                className="text-xs text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-0.5"
              >
                <span>تقرير</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Admin only: Total Outstanding */}
          {isAdmin && (
            <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-xs hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium text-sm">
                  المبالغ المستحقة
                </span>
                <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl">
                  <CreditCard className="w-6 h-6" />
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-extrabold text-gray-900 font-mono">
                    {formatEGP(stats?.totalOutstandingBalance ?? stats?.totalOutstanding ?? 0)}
                  </span>
                </div>
                <Link
                  href="/reports/debtors"
                  className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center gap-0.5"
                >
                  <span>المدينين</span>
                  <ArrowUpLeft className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Navigation Cards */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-gray-900">اختصارات سريعة</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/students/new"
            className="group flex min-h-20 items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-blue-400 hover:bg-blue-50/40 active:bg-blue-50"
          >
            <div className="p-3 rounded-xl bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-sm group-hover:text-blue-600 transition-colors">
                سجّل طالب جديد
              </h3>
            </div>
          </Link>

          <Link
            href="/students"
            className="group flex min-h-20 items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-blue-400 hover:bg-blue-50/40 active:bg-blue-50"
          >
            <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-sm group-hover:text-indigo-600 transition-colors">
                الطلاب
              </h3>
            </div>
          </Link>

          <Link
            href="/exams"
            className="group flex min-h-20 items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-blue-400 hover:bg-blue-50/40 active:bg-blue-50"
          >
            <div className="p-3 rounded-xl bg-amber-50 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <ClipboardList className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 text-sm group-hover:text-amber-600 transition-colors">
                الامتحانات والدرجات
              </h3>
            </div>
          </Link>

          {isAdmin && (
            <>
              <Link
                href="/reports/financial"
                className="group flex min-h-20 items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition-colors hover:border-blue-400 hover:bg-blue-50/40 active:bg-blue-50"
              >
                <div className="p-3 rounded-xl bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                  <FileBarChart className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-sm group-hover:text-purple-600 transition-colors">
                    التقارير المالية
                  </h3>
                </div>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

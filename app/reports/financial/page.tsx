'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { downloadCSV } from '@/lib/csv';
import { formatEGP } from '@/lib/format';
import { Alert } from '@/components/Alert';
import { getArabicErrorMessage } from '@/lib/errors';
import {
  FileBarChart,
  Calendar,
  Download,
  CreditCard,
  Banknote,
  DollarSign,
  AlertCircle,
} from 'lucide-react';

interface SummaryItem {
  subjectId: string | null;
  subjectName: string;
  levelId: string | null;
  levelName: string;
  archivedStudentsCount: number;
  charged: string;
  collected: string;
  waived: string;
  outstanding: string;
}

export default function FinancialSummaryPage() {
  useProtected(true); // Admin only

  const [month, setMonth] = useState('');

  useEffect(() => {
    setMonth(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Africa/Cairo',
        year: 'numeric',
        month: '2-digit',
      }).format(new Date())
    );
  }, []);
  const [summaryList, setSummaryList] = useState<SummaryItem[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [summaryTotals, setSummaryTotals] = useState({
    charged: '0',
    collected: '0',
    waived: '0',
    outstanding: '0',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSummary = useCallback(async () => {
    if (!month) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await api.get<{
        month: string;
        summary: SummaryItem[];
        data: SummaryItem[];
        total: number;
        totalPages: number;
        summaryTotals: typeof summaryTotals;
      }>(
        `/reports/financial?month=${month}&page=${page}&pageSize=${pageSize}`
      );
      setSummaryList(res?.summary || []);
      setTotal(res?.total || 0);
      setTotalPages(res?.totalPages || 1);
      setSummaryTotals(res?.summaryTotals || {
        charged: '0', collected: '0', waived: '0', outstanding: '0',
      });
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل الملخص المالي الشهري'));
    } finally {
      setIsLoading(false);
    }
  }, [month, page]);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams({ month, page: '1', pageSize: '100' });
      const firstPage = await api.get<{
        summary: SummaryItem[];
        totalPages: number;
      }>(`/reports/financial?${params.toString()}`);
      const allSummary = [...(firstPage.summary || [])];
      for (let nextPage = 2; nextPage <= (firstPage.totalPages || 1); nextPage++) {
        params.set('page', String(nextPage));
        const result = await api.get<{ summary: SummaryItem[] }>(
          `/reports/financial?${params.toString()}`
        );
        allSummary.push(...(result.summary || []));
      }
    const headers = [
      'المادة',
      'المستوى',
      'طلاب محذوفون من السجل النشط',
      'المبالغ المفروضة (Charged)',
      'المبالغ المحصلة (Collected)',
      'المبالغ المعفاة (Waived)',
      'المبالغ المتبقية المستحقة (Outstanding)',
    ];

    const rows = allSummary.map((s) => [
      s.subjectName,
      s.levelName,
      s.archivedStudentsCount,
      s.charged,
      s.collected,
      s.waived,
      s.outstanding,
    ]);

    downloadCSV(`الملخص_المالي_الشهري_${month}`, headers, rows);
    } catch (err: any) {
      setError(err?.message || 'تعذر تصدير الملخص المالي');
    }
  };

  const totalCharged = Number(summaryTotals.charged);
  const totalCollected = Number(summaryTotals.collected);
  const totalWaived = Number(summaryTotals.waived);
  const totalOutstanding = Number(summaryTotals.outstanding);

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden animate-in fade-in duration-200">
      {/* Title & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">الملخص المالي الشهري</h1>
          <p className="text-sm text-gray-500 mt-1">
            تقرير تفصيلي بالإيرادات والمبالغ المفروضة والمحصلة والمعفاة والمتأخرات لكل مادة ومستوى
          </p>
        </div>

        <button
          type="button"
          disabled={total === 0}
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl shadow-md shadow-emerald-500/20 text-sm transition-all disabled:opacity-50 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>تصدير ملف Excel / CSV</span>
        </button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Month Selector */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-wrap items-center gap-3">
        <Calendar className="w-5 h-5 text-blue-600" />
        <label className="text-sm font-bold text-gray-800 shrink-0">الشهر المالي:</label>
        <input
          type="month"
          value={month}
          onChange={(e) => {
            setMonth(e.target.value);
            setPage(1);
          }}
          className="max-w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600 font-mono"
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-xs text-gray-500 font-medium">إجمالي المفروض (Charged)</span>
          <div className="mt-2 break-words text-2xl font-extrabold text-gray-900 font-mono">
            {formatEGP(totalCharged)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-xs text-emerald-600 font-medium">إجمالي المحصل (Collected)</span>
          <div className="mt-2 break-words text-2xl font-extrabold text-emerald-600 font-mono">
            {formatEGP(totalCollected)}
          </div>
        </div>

        <Link
          href={`/reports/waived${month ? `?month=${encodeURIComponent(month)}` : ''}`}
          className="block rounded-2xl border border-gray-200 bg-white p-5 shadow-xs transition-colors hover:border-purple-300 hover:bg-purple-50/40"
        >
          <span className="text-xs text-purple-600 font-medium">إجمالي المعفى (Waived)</span>
          <div className="mt-2 break-words text-2xl font-extrabold text-purple-600 font-mono">
            {formatEGP(totalWaived)}
          </div>
        </Link>
        <Link
          href="/reports/debtors"
          className="block rounded-2xl border border-gray-200 bg-white p-5 shadow-xs transition-colors hover:border-rose-300 hover:bg-rose-50/40"
        >
          <span className="text-xs text-rose-600 font-medium">إجمالي المتبقي (Outstanding)</span>
          <div className="mt-2 break-words text-2xl font-extrabold text-rose-600 font-mono">
            {formatEGP(totalOutstanding)}
          </div>
        </Link>
      </div>

      {/* Summary Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="md:hidden p-3 space-y-3">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-gray-400">جاري تحميل الملخص المالي...</p>
          ) : total === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">
              لا توجد بيانات مالية مسجلة لشهر {month}
            </p>
          ) : (
            summaryList.map((item) => (
              <article
                key={`${item.levelId}-${item.subjectId}`}
                className="min-w-0 space-y-3 rounded-xl border border-gray-200 p-3"
              >
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-bold text-gray-900">{item.subjectName}</h3>
                  <p className="mt-1 break-words text-xs font-semibold text-gray-600">
                    {item.levelName}
                  </p>
                  {item.archivedStudentsCount > 0 && (
                    <span className="mt-1 block w-fit max-w-full break-words rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                      يتضمن {item.archivedStudentsCount} طالباً محذوفاً
                    </span>
                  )}
                </div>
                <dl className="grid grid-cols-2 gap-2">
                  <div className="min-w-0 rounded-lg bg-gray-50 p-2">
                    <dt className="text-[11px] font-semibold text-gray-600">المفروض</dt>
                    <dd className="mt-1 break-words font-mono text-sm font-bold text-gray-900">
                      {formatEGP(item.charged)}
                    </dd>
                  </div>
                  <div className="min-w-0 rounded-lg bg-emerald-50 p-2">
                    <dt className="text-[11px] font-semibold text-emerald-700">المحصل</dt>
                    <dd className="mt-1 break-words font-mono text-sm font-bold text-emerald-700">
                      {formatEGP(item.collected)}
                    </dd>
                  </div>
                  <Link
                    href={item.subjectId && item.levelId
                      ? `/reports/waived?month=${encodeURIComponent(month)}&subjectId=${encodeURIComponent(item.subjectId)}&levelId=${encodeURIComponent(item.levelId)}`
                      : `/reports/waived?month=${encodeURIComponent(month)}`}
                    className="min-w-0 rounded-lg bg-purple-50 p-2 transition-colors hover:bg-purple-100"
                  >
                    <dt className="text-[11px] font-semibold text-purple-700">المعفى</dt>
                    <dd className="mt-1 break-words font-mono text-sm font-bold text-purple-700">
                      {formatEGP(item.waived)}
                    </dd>
                  </Link>
                  <Link
                    href={item.subjectId && item.levelId
                      ? `/reports/debtors?subjectId=${encodeURIComponent(item.subjectId)}&levelId=${encodeURIComponent(item.levelId)}`
                      : '/reports/debtors'}
                    className="min-w-0 rounded-lg bg-rose-50 p-2 transition-colors hover:bg-rose-100"
                  >
                    <dt className="text-[11px] font-semibold text-rose-700">المتبقي</dt>
                    <dd className="mt-1 break-words font-mono text-sm font-bold text-rose-700">
                      {formatEGP(item.outstanding)}
                    </dd>
                  </Link>
                </dl>
              </article>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
              <tr>
                <th className="py-3.5 px-4">المادة</th>
                <th className="py-3.5 px-4">المستوى الدراسي</th>
                <th className="py-3.5 px-4">المفروض</th>
                <th className="py-3.5 px-4">المحصل</th>
                <th className="py-3.5 px-4">المعفى</th>
                <th className="py-3.5 px-4">المتبقي المطلوب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    جاري تحميل الملخص المالي...
                  </td>
                </tr>
              ) : total === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    لا توجد بيانات مالية مسجلة لشهر {month}
                  </td>
                </tr>
              ) : (
                summaryList.map((item) => (
                  <tr key={`${item.levelId}-${item.subjectId}`} className="hover:bg-gray-50/50">
                    <td className="py-3.5 px-4 font-bold text-gray-800">
                      {item.subjectName}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-gray-700 text-xs">
                      {item.levelName}
                      {item.archivedStudentsCount > 0 && (
                        <span className="block mt-1 w-fit px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                          يتضمن {item.archivedStudentsCount} طالباً محذوفاً
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-gray-900">
                      {formatEGP(item.charged)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">
                      {formatEGP(item.collected)}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-purple-600">
                      <Link
                        href={item.subjectId && item.levelId
                          ? `/reports/waived?month=${encodeURIComponent(month)}&subjectId=${encodeURIComponent(item.subjectId)}&levelId=${encodeURIComponent(item.levelId)}`
                          : `/reports/waived?month=${encodeURIComponent(month)}`}
                        className="rounded px-1 hover:bg-purple-50 hover:underline"
                      >
                        {formatEGP(item.waived)}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-rose-600">
                      <Link
                        href={item.subjectId && item.levelId
                          ? `/reports/debtors?subjectId=${encodeURIComponent(item.subjectId)}&levelId=${encodeURIComponent(item.levelId)}`
                          : '/reports/debtors'}
                        className="rounded px-1 hover:bg-rose-50 hover:underline"
                      >
                        {formatEGP(item.outstanding)}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3">
            <span className="text-xs text-gray-500">
              عرض {(page - 1) * pageSize + 1} إلى {Math.min(page * pageSize, total)} من {total} مادة/مستوى · 20 لكل صفحة
            </span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1 || isLoading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">السابق</button>
              <span className="text-xs font-bold">{page} / {totalPages}</span>
              <button type="button" disabled={page >= totalPages || isLoading} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">التالي</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

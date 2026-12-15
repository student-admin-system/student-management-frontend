'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { downloadCSV } from '@/lib/csv';
import { formatEGP, formatNumber } from '@/lib/format';
import { Alert } from '@/components/Alert';
import { Level, PaginatedResult, Subject } from '@/lib/types';
import { getArabicErrorMessage } from '@/lib/errors';
import { Calendar, Download, Search, UserRound } from 'lucide-react';

interface WaivedCharge {
  id: string;
  studentId: string;
  studentNumber: number;
  studentName: string;
  studentDeletedAt?: string | null;
  subjectId: string | null;
  subjectName: string | null;
  levelId: string | null;
  levelName: string | null;
  billedMonth: string;
  type: 'SUBSCRIPTION' | 'PER_LESSON';
  amount: string;
  waivedAt?: string | null;
  lessonDate?: string | null;
}

function WaivedChargesReportContent() {
  useProtected();
  const searchParams = useSearchParams();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(searchParams.get('subjectId') || '');
  const [selectedLevelId, setSelectedLevelId] = useState(searchParams.get('levelId') || '');
  const [month, setMonth] = useState(searchParams.get('month') || '');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [charges, setCharges] = useState<WaivedCharge[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalWaivedAmount, setTotalWaivedAmount] = useState('0');
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.get<Subject[]>('/subjects')
      .then((result) => setSubjects(result || []))
      .catch(() => setError('تعذر تحميل بيانات المواد والمستويات'));
  }, []);

  const levels = useMemo(() => {
    const selected = subjects.find((subject) => subject.id === selectedSubjectId);
    return (selected?.levels || []) as Level[];
  }, [selectedSubjectId, subjects]);

  const fetchCharges = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const params = new URLSearchParams({ page: String(page), pageSize: '20' });
      if (selectedSubjectId) params.set('subjectId', selectedSubjectId);
      if (selectedLevelId) params.set('levelId', selectedLevelId);
      if (month) params.set('month', month);
      if (search.trim()) params.set('search', search.trim());
      const result = await api.get<PaginatedResult<WaivedCharge> & {
        totalWaivedAmount: string;
      }>(`/reports/waived?${params.toString()}`);
      setCharges(result.data || []);
      setTotal(result.total || 0);
      setTotalPages(result.totalPages || 1);
      setTotalWaivedAmount(result.totalWaivedAmount || '0');
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل قائمة الرسوم المعفاة'));
    } finally {
      setIsLoading(false);
    }
  }, [selectedSubjectId, selectedLevelId, month, search, page]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) void fetchCharges();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchCharges]);

  const handleExport = async () => {
    if (!total) return;
    try {
      setIsExporting(true);
      const params = new URLSearchParams({ page: '1', pageSize: '100' });
      if (selectedSubjectId) params.set('subjectId', selectedSubjectId);
      if (selectedLevelId) params.set('levelId', selectedLevelId);
      if (month) params.set('month', month);
      if (search.trim()) params.set('search', search.trim());
      const firstPage = await api.get<PaginatedResult<WaivedCharge>>(
        `/reports/waived?${params.toString()}`
      );
      const allCharges = [...(firstPage.data || [])];
      for (let nextPage = 2; nextPage <= (firstPage.totalPages || 1); nextPage++) {
        params.set('page', String(nextPage));
        const result = await api.get<PaginatedResult<WaivedCharge>>(
          `/reports/waived?${params.toString()}`
        );
        allCharges.push(...(result.data || []));
      }
      downloadCSV(
        `الرسوم_المعفاة${month ? `_${month}` : ''}`,
        ['رقم الطالب', 'اسم الطالب', 'المادة', 'المستوى', 'الشهر', 'نوع الرسم', 'المبلغ', 'تاريخ الإعفاء'],
        allCharges.map((charge) => [
          charge.studentNumber,
          charge.studentName,
          charge.subjectName || '-',
          charge.levelName || '-',
          charge.billedMonth,
          charge.type === 'SUBSCRIPTION' ? 'اشتراك شهري' : 'حصة',
          charge.amount,
          charge.waivedAt?.slice(0, 10) || '-',
        ])
      );
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تصدير الرسوم المعفاة'));
    } finally {
      setIsExporting(false);
    }
  };

  const changeFilter = (update: () => void) => {
    update();
    setPage(1);
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">تقرير الرسوم المعفاة</h1>
          <p className="mt-1 text-sm text-gray-500">سجل الرسوم التي تم إعفاؤها مع التصفية حسب المادة والمستوى والشهر</p>
        </div>
        <button
          type="button"
          disabled={!total || isExporting}
          onClick={handleExport}
          className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50 sm:self-auto"
        >
          <Download className="h-4 w-4" />
          {isExporting ? 'جاري التصدير...' : 'تصدير CSV'}
        </button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <section className="grid min-w-0 grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <label className="min-w-0 text-xs font-bold text-gray-700">
          المادة
          <select
            value={selectedSubjectId}
            onChange={(event) => changeFilter(() => {
              setSelectedSubjectId(event.target.value);
              setSelectedLevelId('');
            })}
            className="mt-1 min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm"
          >
            <option value="">كل المواد</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name}</option>)}
          </select>
        </label>
        <label className="min-w-0 text-xs font-bold text-gray-700">
          المستوى
          <select
            value={selectedLevelId}
            onChange={(event) => changeFilter(() => setSelectedLevelId(event.target.value))}
            disabled={!selectedSubjectId}
            className="mt-1 min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm disabled:opacity-50"
          >
            <option value="">كل المستويات</option>
            {levels.map((level) => <option key={level.id} value={level.id}>{level.name}</option>)}
          </select>
        </label>
        <label className="min-w-0 text-xs font-bold text-gray-700">
          الشهر
          <span className="relative mt-1 block">
            <Calendar className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
            <input
              type="month"
              value={month}
              onChange={(event) => changeFilter(() => setMonth(event.target.value))}
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm"
            />
          </span>
        </label>
        <label className="min-w-0 text-xs font-bold text-gray-700">
          البحث عن طالب
          <span className="relative mt-1 block">
            <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => changeFilter(() => setSearch(event.target.value))}
              placeholder="الاسم أو رقم الطالب"
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm"
            />
          </span>
        </label>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-4">
          <h2 className="text-sm font-bold text-gray-900">الرسوم المعفاة ({formatNumber(total)})</h2>
          <span className="text-sm font-bold text-purple-700">إجمالي الإعفاء: {formatEGP(totalWaivedAmount)}</span>
        </div>
        {isLoading ? (
          <p className="py-12 text-center text-sm text-gray-400">جاري تحميل الرسوم المعفاة...</p>
        ) : charges.length === 0 ? (
          <p className="py-12 text-center text-sm text-gray-400">لا توجد رسوم معفاة تطابق عوامل التصفية</p>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-right text-sm">
                <thead className="bg-gray-50 text-xs font-bold text-gray-600">
                  <tr>
                    <th className="px-4 py-3">الطالب</th><th className="px-4 py-3">المادة / المستوى</th>
                    <th className="px-4 py-3">الشهر</th><th className="px-4 py-3">نوع الرسم</th>
                    <th className="px-4 py-3">المبلغ</th><th className="px-4 py-3">تاريخ الإعفاء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {charges.map((charge) => (
                    <tr key={charge.id}>
                      <td className="px-4 py-3 font-bold">
                        <Link className="hover:text-blue-600" href={`/students/${charge.studentId}`}>{charge.studentName}</Link>
                        <span className="mr-2 font-mono text-xs text-gray-400">#{charge.studentNumber}</span>
                      </td>
                      <td className="px-4 py-3">{charge.subjectName || '-'} · {charge.levelName || '-'}</td>
                      <td className="px-4 py-3 font-mono">{charge.billedMonth}</td>
                      <td className="px-4 py-3">{charge.type === 'SUBSCRIPTION' ? 'اشتراك شهري' : 'حصة منفردة'}</td>
                      <td className="px-4 py-3 font-mono font-bold text-purple-700">{formatEGP(charge.amount)}</td>
                      <td className="px-4 py-3 font-mono text-xs">{charge.waivedAt?.slice(0, 10) || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="space-y-2 p-3 md:hidden">
              {charges.map((charge) => (
                <article key={charge.id} className="min-w-0 rounded-xl border border-gray-200 p-3">
                  <Link href={`/students/${charge.studentId}`} className="flex items-center gap-2 font-bold text-gray-900">
                    <UserRound className="h-4 w-4 shrink-0 text-gray-400" />
                    <span className="break-words">{charge.studentName}</span>
                    <span className="font-mono text-xs text-gray-400">#{charge.studentNumber}</span>
                  </Link>
                  <p className="mt-2 text-xs text-gray-600">{charge.subjectName || '-'} · {charge.levelName || '-'}</p>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span>{charge.billedMonth} · {charge.type === 'SUBSCRIPTION' ? 'اشتراك' : 'حصة'}</span>
                    <strong className="font-mono text-purple-700">{formatEGP(charge.amount)}</strong>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
        {total > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3">
            <span className="text-xs text-gray-500">عرض {(page - 1) * 20 + 1} إلى {Math.min(page * 20, total)} من {total}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1 || isLoading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">السابق</button>
              <span className="text-xs font-bold">{page} / {totalPages}</span>
              <button type="button" disabled={page >= totalPages || isLoading} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">التالي</button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default function WaivedChargesReportPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-gray-400">جاري تحميل التقرير...</div>}>
      <WaivedChargesReportContent />
    </Suspense>
  );
}

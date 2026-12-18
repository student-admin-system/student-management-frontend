'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { downloadCSV } from '@/lib/csv';
import { formatEGP } from '@/lib/format';
import { PaginatedResult } from '@/lib/types';
import { Alert } from '@/components/Alert';
import { getArabicErrorMessage } from '@/lib/errors';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import {
  Banknote,
  Download,
  User,
  CreditCard,
  Search,
} from 'lucide-react';

interface DailyCollectionItem {
  id: string;
  amount: string;
  receivedOn: string;
  entryTimestamp: string;
  student: {
    id: string;
    studentNumber: number;
    fullName: string;
    deletedAt?: string | null;
  };
  recordedBy: {
    id: string;
    name: string;
    username: string;
  };
  charge?: {
    subject?: { id: string; name: string } | null;
    level?: { id: string; name: string } | null;
  } | null;
}

export default function DailyCollectionsPage() {
  useProtected();

  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date())
  );
  const [payments, setPayments] = useState<DailyCollectionItem[]>([]);
  const [totalAmount, setTotalAmount] = useState('0');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 20;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCollections = useCallback(async () => {
    if (!date) return;
    try {
      setIsLoading(true);
      setError(null);
      const params = new URLSearchParams({
        date,
        page: String(page),
        pageSize: String(pageSize),
      });
      if (search.trim()) params.set('search', search.trim());
      const res = await api.get<PaginatedResult<DailyCollectionItem> & {
        date: string;
        totalAmount: string;
        paymentsCount: number;
        payments: DailyCollectionItem[];
      }>(`/reports/collections?${params.toString()}`);

      setPayments(res?.payments || []);
      setTotalAmount(res?.totalAmount || '0');
      setTotal(res?.total ?? res?.paymentsCount ?? 0);
      setTotalPages(res?.totalPages ?? 1);
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل تحصيلات اليوم'));
    } finally {
      setIsLoading(false);
    }
  }, [date, page, search]);

  useEffect(() => {
    fetchCollections();
  }, [fetchCollections]);

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams({
        date,
        page: '1',
        pageSize: '100',
      });
      if (search.trim()) params.set('search', search.trim());
      const firstPage = await api.get<PaginatedResult<DailyCollectionItem> & {
        payments: DailyCollectionItem[];
      }>(`/reports/collections?${params.toString()}`);
      const allPayments = [...(firstPage.payments || firstPage.data || [])];
      for (let nextPage = 2; nextPage <= (firstPage.totalPages || 1); nextPage++) {
        params.set('page', String(nextPage));
        const result = await api.get<PaginatedResult<DailyCollectionItem> & {
          payments: DailyCollectionItem[];
        }>(`/reports/collections?${params.toString()}`);
        allPayments.push(...(result.payments || result.data || []));
      }
    const headers = [
      'رقم الطالب',
      'اسم الطالب',
      'المادة',
      'حالة الطالب',
      'مبلغ السداد',
      'تاريخ الاستلام',
      'وقت التسجيل',
      'المسؤول عن التحصيل',
    ];

    const rows = allPayments.map((p) => [
      p.student?.studentNumber,
      p.student?.fullName,
      p.charge?.subject?.name || '-',
      p.student?.deletedAt ? 'محذوف من السجل النشط' : 'نشط',
      p.amount,
      p.receivedOn,
      new Date(p.entryTimestamp).toLocaleTimeString('ar-EG'),
      p.recordedBy?.name || '-',
    ]);

    downloadCSV(`تحصيلات_${date}`, headers, rows);
    } catch (err: any) {
      setError(err?.message || 'تعذر تصدير تحصيلات اليوم');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Title & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">تحصيلات اليوم</h1>
          <p className="mt-1 text-sm text-gray-500">الدفعات اللي اتسجلت في يوم محدد</p>
        </div>

        <button
          type="button"
          disabled={payments.length === 0}
          onClick={handleExportCSV}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>تصدير CSV</span>
        </button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <div className="grid min-w-0 grid-cols-2 gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs">
        <label className="min-w-0 text-xs font-bold text-gray-700">
          تاريخ التحصيل
          <span className="relative mt-1 block">
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setPage(1);
              }}
              className="min-h-11 w-full max-w-full rounded-xl border border-gray-200 bg-gray-50 py-2 px-3 text-sm font-bold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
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
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="الاسم أو الرقم"
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pr-9 pl-3 text-sm"
            />
          </span>
        </label>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <div className="min-w-0">
          <span className="text-xs font-bold text-emerald-800">إجمالي تحصيلات اليوم</span>
          {isLoading ? (
            <SkeletonBlock className="mt-2 h-7 w-36 max-w-full" />
          ) : (
            <div className="mt-1 break-words font-mono text-2xl font-black text-emerald-700">
              {formatEGP(totalAmount)}
            </div>
          )}
        </div>
        <div className="shrink-0 rounded-xl bg-white p-3 text-emerald-600">
          <Banknote className="h-5 w-5" />
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-blue-600" />
            <span>دفعات التحصيل ({total})</span>
          </h2>
        </div>

        <div className="space-y-2 p-3 md:hidden">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-gray-500">بنحمّل التحصيلات...</p>
          ) : payments.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">مفيش تحصيلات في اليوم ده.</p>
          ) : payments.map((payment) => (
            <article key={payment.id} className="min-w-0 rounded-xl border border-gray-200 p-3">
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/students/${payment.student?.id}`} className="break-words text-sm font-bold text-gray-900 hover:text-blue-600">
                    {payment.student?.fullName}
                  </Link>
                  <p className="mt-1 text-xs text-gray-500">
                    #{payment.student?.studentNumber} · {payment.charge?.subject?.name || 'اشتراك'}
                  </p>
                </div>
                <strong className="shrink-0 font-mono text-sm text-emerald-700">{formatEGP(payment.amount)}</strong>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {payment.receivedOn} · {payment.recordedBy?.name || '-'}
              </p>
            </article>
          ))}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
              <tr>
                <th className="py-3 px-2 sm:px-4 hidden sm:table-cell">رقم الطالب</th>
                <th className="py-3 px-2 sm:px-4">اسم الطالب</th>
                <th className="py-3 px-2 sm:px-4">المادة</th>
                <th className="py-3 px-2 sm:px-4">المبلغ المسدد</th>
                <th className="py-3 px-2 sm:px-4 hidden sm:table-cell">تاريخ الاستلام</th>
                <th className="py-3 px-2 sm:px-4 hidden lg:table-cell">وقت التسجيل</th>
                <th className="py-3 px-2 sm:px-4 hidden md:table-cell">المسؤول عن التسجيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    بنحمّل التحصيلات...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    مفيش تحصيلات في اليوم ده.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50/50">
                    <td className="py-3 px-2 sm:px-4 font-mono font-bold text-gray-600 hidden sm:table-cell">
                      #{p.student?.studentNumber}
                    </td>
                    <td className="py-3 px-2 sm:px-4 font-bold text-gray-900 break-words">
                      <Link
                        href={`/students/${p.student?.id}`}
                        className="hover:text-blue-600 hover:underline"
                      >
                        {p.student?.fullName}
                      </Link>
                      {p.student?.deletedAt && (
                        <span className="block mt-1 w-fit px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                          محذوف من السجل النشط
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs font-bold text-gray-700">
                      {p.charge?.subject?.name || '-'}
                    </td>
                    <td className="py-3 px-2 sm:px-4 font-mono font-bold text-emerald-600 text-sm sm:text-base whitespace-nowrap">
                      {formatEGP(p.amount)}
                    </td>
                    <td className="py-3 px-2 sm:px-4 font-mono text-xs text-gray-700 hidden sm:table-cell">
                      {p.receivedOn}
                    </td>
                    <td className="py-3 px-2 sm:px-4 font-mono text-xs text-gray-500 hidden lg:table-cell">
                      {new Date(p.entryTimestamp).toLocaleTimeString('ar-EG')}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs text-gray-700 hidden md:table-cell">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-gray-100">
                        <User className="w-3.5 h-3.5 text-gray-400" />
                        <span>{p.recordedBy?.name || '-'}</span>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-3 py-3 sm:flex-row sm:px-4">
            <span className="text-xs text-gray-500">
              {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} من {total}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1 || isLoading} onClick={() => setPage((value) => Math.max(1, value - 1))} className="min-h-10 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">السابق</button>
              <span className="text-xs font-bold">{page} / {totalPages}</span>
              <button type="button" disabled={page >= totalPages || isLoading} onClick={() => setPage((value) => Math.min(totalPages, value + 1))} className="min-h-10 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">التالي</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

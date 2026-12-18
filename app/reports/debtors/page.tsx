'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { Subject, Level, PaginatedResult } from '@/lib/types';
import { formatEGP } from '@/lib/format';
import { downloadCSV } from '@/lib/csv';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import { CustomSelect } from '@/components/CustomSelect';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import { getArabicErrorMessage } from '@/lib/errors';
import {
  Users,
  Download,
  CreditCard,
  Phone,
  BookOpen,
} from 'lucide-react';

interface DebtorItem {
  studentId: string;
  studentNumber: number;
  fullName: string;
  deletedAt?: string | null;
  guardianPhone?: string | null;
  studentPhone?: string | null;
  levelId?: string | null;
  levelName?: string | null;
  totalUnpaid: string;
  oldestUnpaidMonth?: string | null;
  unpaidChargesCount: number;
  unpaidCharges: Array<{ id: string; billedMonth: string; amount: string }>;
}

function DebtorsReportContent() {
  useProtected();
  const searchParams = useSearchParams();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(searchParams.get('subjectId') || '');
  const [selectedLevelId, setSelectedLevelId] = useState(searchParams.get('levelId') || '');

  const [debtors, setDebtors] = useState<DebtorItem[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOutstanding, setTotalOutstanding] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [waiveTarget, setWaiveTarget] = useState<{
    id: string;
    billedMonth: string;
    amount: string;
  } | null>(null);
  const [isWaiving, setIsWaiving] = useState(false);

  // Load subjects & levels
  useEffect(() => {
    async function loadStructure() {
      try {
        const subs = await api.get<Subject[]>('/subjects');
        setSubjects(subs || []);
      } catch {
        setError('تعذر تحميل بيانات المواد');
      }
    }
    loadStructure();
  }, []);

  useEffect(() => {
    setSelectedSubjectId(searchParams.get('subjectId') || '');
    setSelectedLevelId(searchParams.get('levelId') || '');
  }, [searchParams]);

  // Fetch debtors
  const fetchDebtors = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (selectedSubjectId) params.set('subjectId', selectedSubjectId);
      if (selectedLevelId) params.set('levelId', selectedLevelId);
      params.set('page', page.toString());
      params.set('pageSize', pageSize.toString());

      const result = await api.get<PaginatedResult<DebtorItem> & { totalOutstanding: string }>(
        `/reports/debtors?${params.toString()}`
      );
      setDebtors(result.data || []);
      setTotal(result.total ?? result.data?.length ?? 0);
      setTotalPages(result.totalPages ?? 1);
      setTotalOutstanding(Number(result.totalOutstanding || 0));
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل قائمة المدينين'));
    } finally {
      setIsLoading(false);
    }
  }, [selectedSubjectId, selectedLevelId, page]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) void fetchDebtors();
    });
    return () => {
      cancelled = true;
    };
  }, [fetchDebtors]);

  const handleWaiveCharge = async () => {
    if (!waiveTarget) return;
    try {
      setIsWaiving(true);
      setError(null);
      setSuccess(null);
      await api.post(`/charges/${waiveTarget.id}/waive`);
      setWaiveTarget(null);
      setSuccess('تم إعفاء الرسم واستبعاده من المبلغ المستحق');
      if (page === 1) {
        await fetchDebtors();
      } else {
        setPage(1);
      }

    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إعفاء الرسوم'));
    } finally {
      setIsWaiving(false);
    }
  };

  const activeSubject = subjects.find((subject) => subject.id === selectedSubjectId);
  const availableLevels = (() => {
    const levels = activeSubject?.levels
      ? activeSubject.levels
      : subjects.flatMap((subject) => subject.levels || []);
    const uniqueLevels = new Map<string, Level>();
    levels.forEach((level) => {
      if (level.isActive) uniqueLevels.set(level.id, level);
    });
    return Array.from(uniqueLevels.values());
  })();

  const handleExportCSV = () => {
    const headers = [
      'رقم الطالب',
      'اسم الطالب',
      'حالة الطالب',
      'المستوى والمادة',
      'إجمالي المبلغ المستحق',
      'أقدم شهر غير مسدد',
      'عدد الرسوم غير المسددة',
      'هاتف ولي الأمر',
      'هاتف الطالب',
    ];

    const rows = debtors.map((d) => [
      d.studentNumber,
      d.fullName,
      d.deletedAt ? 'محذوف من السجل النشط' : 'نشط',
      d.levelName || '-',
      d.totalUnpaid,
      d.oldestUnpaidMonth || '-',
      d.unpaidChargesCount,
      d.guardianPhone || '-',
      d.studentPhone || '-',
    ]);

    downloadCSV('قائمة_المدينين_والمتأخرات', headers, rows);
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden animate-in fade-in duration-200">
      {/* Title & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">الطلاب عليهم مستحقات</h1>
          <p className="mt-1 text-sm text-gray-500">الطلاب والرسوم اللي لسه متسددتش</p>
        </div>

        <button
          type="button"
          disabled={debtors.length === 0}
          onClick={handleExportCSV}
          className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>تصدير CSV</span>
        </button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* KPI Summary */}
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-xs text-gray-500 font-medium">عدد الطلاب المدينين</span>
          {isLoading ? (
            <SkeletonBlock className="mt-3 h-7 w-24" />
          ) : (
            <div className="mt-2 text-2xl font-extrabold text-gray-900 font-mono">
              {total} <span className="text-xs text-gray-500 font-normal">طالب</span>
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-xs text-gray-500 font-medium">إجمالي المبالغ المتأخرة</span>
          {isLoading ? (
            <SkeletonBlock className="mt-3 h-7 w-32 max-w-full" />
          ) : (
            <div className="mt-2 break-words text-2xl font-extrabold text-rose-600 font-mono">
              {formatEGP(totalOutstanding)}
            </div>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid min-w-0 grid-cols-1 gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:grid-cols-2">
        <label className="min-w-0 text-xs font-bold text-gray-700">
          المادة
          <CustomSelect
            value={selectedSubjectId}
            onChange={(nextSubjectId) => {
              setSelectedSubjectId(nextSubjectId);
              setSelectedLevelId('');
              setPage(1);
            }}
            placeholder="جميع المواد"
            ariaLabel="تصفية المدينين حسب المادة"
            options={[
              { value: '', label: 'جميع المواد' },
              ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
            ]}
          />
        </label>

        <label className="min-w-0 text-xs font-bold text-gray-700">
          المستوى
          <CustomSelect
            value={selectedLevelId}
            onChange={(nextLevelId) => {
              setSelectedLevelId(nextLevelId);
              setPage(1);
            }}
            placeholder="جميع المستويات"
            ariaLabel="تصفية المدينين حسب المستوى"
            options={[
              { value: '', label: 'جميع المستويات' },
              ...availableLevels.map((level) => ({ value: level.id, label: level.name })),
            ]}
          />
        </label>
      </div>

      {/* Debtors Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="md:hidden p-3 space-y-3">
          {isLoading ? (
            <p className="py-8 text-center text-sm text-gray-500">بنحمّل التقرير...</p>
          ) : debtors.length === 0 ? (
            <p className="py-8 text-center text-sm font-bold text-emerald-600">
              مفيش مبالغ متأخرة.
            </p>
          ) : (
            debtors.map((d) => (
              <article
                key={d.studentId}
                className="min-w-0 space-y-3 rounded-xl border border-gray-200 p-3"
              >
                <div className="flex min-w-0 items-start gap-2">
                  <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-1 font-mono text-xs font-bold text-gray-600">
                    #{d.studentNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/students/${d.studentId}`}
                      className="break-words text-sm font-bold text-gray-900 hover:text-blue-600"
                    >
                      {d.fullName}
                    </Link>
                    {d.deletedAt && (
                      <span className="mt-1 block w-fit rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                        محذوف من السجل النشط
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg bg-rose-50 px-3 py-2">
                  <span className="text-xs font-semibold text-rose-800">المبلغ المستحق</span>
                  <span className="break-words text-left font-mono text-sm font-black text-rose-700">
                    {formatEGP(d.totalUnpaid)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {!d.deletedAt && (
                    <Link
                      href={`/payments?studentId=${d.studentId}`}
                      className="inline-flex min-h-11 items-center justify-center rounded-lg bg-teal-50 px-3 text-sm font-bold text-teal-700"
                    >
                      دفع
                    </Link>
                  )}
                  {d.unpaidCharges.length > 0 && (
                    <details className="min-w-0 rounded-lg border border-purple-100 bg-purple-50">
                      <summary className="min-h-11 cursor-pointer px-3 py-3 text-center text-xs font-bold text-purple-700">
                        إعفاء رسوم ({d.unpaidCharges.length})
                      </summary>
                      <div className="space-y-2 border-t border-purple-100 p-2">
                        {d.unpaidCharges.map((charge) => (
                          <button
                            key={charge.id}
                            type="button"
                            onClick={() => setWaiveTarget(charge)}
                            className="min-h-11 w-full break-words rounded-lg bg-white px-2 py-2 text-xs font-bold text-purple-700"
                          >
                            إعفاء {charge.billedMonth} ({formatEGP(charge.amount)})
                          </button>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              </article>
            ))
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
              <tr>
                <th className="py-3 px-4">رقم الطالب</th>
                <th className="py-3 px-4">اسم الطالب</th>
                <th className="py-3 px-4">المستوى / المادة</th>
                <th className="py-3 px-4">إجمالي المبلغ المستحق</th>
                <th className="py-3 px-4">أقدم شهر متأخر</th>
                <th className="py-3 px-4">هاتف ولي الأمر</th>
                <th className="py-3 px-4 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-gray-400">
                    بنحمّل التقرير...
                  </td>
                </tr>
              ) : debtors.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-emerald-600 font-bold">
                    مفيش مبالغ متأخرة.
                  </td>
                </tr>
              ) : (
                debtors.map((d) => (
                  <tr key={d.studentId} className="hover:bg-rose-50/20 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-gray-600">
                      #{d.studentNumber}
                    </td>
                    <td className="py-3 px-4 font-bold text-gray-900">
                      <Link
                        href={`/students/${d.studentId}`}
                        className="hover:text-blue-600 hover:underline"
                      >
                        {d.fullName}
                      </Link>
                      {d.deletedAt && (
                        <span className="block mt-1 w-fit px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                          محذوف من السجل النشط
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-gray-600 text-xs">
                      {d.levelName || '-'}
                    </td>
                    <td className="py-3 px-4 font-black text-rose-600 font-mono text-base">
                      {formatEGP(d.totalUnpaid)}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-gray-700">
                      {d.oldestUnpaidMonth || '-'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-gray-600">
                      {d.guardianPhone ? (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          <span>{d.guardianPhone}</span>
                        </span>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex flex-col items-center gap-2 min-w-36">
                        {d.unpaidCharges.map((charge) => (
                          <button
                            key={charge.id}
                            type="button"
                            onClick={() => setWaiveTarget(charge)}
                            className="inline-flex max-w-full items-center justify-center px-2.5 py-1 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-lg text-xs font-bold transition-colors"
                          >
                            إعفاء {charge.billedMonth} ({formatEGP(charge.amount)})
                          </button>
                        ))}
                        {!d.deletedAt && (
                          <Link
                            href={`/payments?studentId=${d.studentId}`}
                            className="inline-flex items-center gap-1 px-3 py-1 bg-teal-50 text-teal-700 hover:bg-teal-100 rounded-lg text-xs font-bold transition-colors"
                          >
                            دفع
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {total > 0 && (
          <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/50 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gray-500 sm:justify-start">
              <span>
                  من {(page - 1) * pageSize + 1} لـ {Math.min(page * pageSize, total)} · الإجمالي{' '}
                  <strong className="text-gray-900">{total}</strong>
              </span>
                <span>20 في الصفحة</span>
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="min-h-10 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 disabled:opacity-50"
                >
                  السابق
                </button>
                <span className="px-1 text-xs font-bold text-gray-700">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                  className="min-h-10 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 disabled:opacity-50"
                >
                  التالي
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!waiveTarget}
        title="إعفاء من الرسوم"
        message={
          waiveTarget
            ? `هل تريد إعفاء الطالب من رسم شهر (${waiveTarget.billedMonth}) بقيمة ${formatEGP(waiveTarget.amount)}؟ سيُستبعد الرسم من الرصيد المستحق.`
            : ''
        }
        confirmText="تأكيد الإعفاء"
        isDanger={false}
        isLoading={isWaiving}
        onConfirm={handleWaiveCharge}
        onCancel={() => setWaiveTarget(null)}
      />
    </div>
  );
}

export default function DebtorsReportPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-gray-400">جاري تحميل التقرير...</div>}>
      <DebtorsReportContent />
    </Suspense>
  );
}

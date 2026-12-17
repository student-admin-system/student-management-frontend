'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { Student } from '@/lib/types';
import { formatEGP } from '@/lib/format';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import { getArabicErrorMessage } from '@/lib/errors';
import {
  FileText,
  Search,
  Printer,
  Calendar,
  Receipt,
  Banknote,
} from 'lucide-react';

interface StatementPageMetadata {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface StatementResponse extends Student {
  chargesPagination: StatementPageMetadata;
  paymentsPagination: StatementPageMetadata;
}

function StatementReportContent() {
  useProtected();
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get('studentId');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [student, setStudent] = useState<Student | null>(null);
  const [chargePage, setChargePage] = useState(1);
  const [paymentPage, setPaymentPage] = useState(1);
  const [chargePagination, setChargePagination] = useState<StatementPageMetadata>({
    page: 1, limit: 20, total: 0, totalPages: 1,
  });
  const [paymentPagination, setPaymentPagination] = useState<StatementPageMetadata>({
    page: 1, limit: 20, total: 0, totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [printDate, setPrintDate] = useState('');
  const [waiveTarget, setWaiveTarget] = useState<{ id: string; month: string } | null>(null);
  const [isWaiving, setIsWaiving] = useState(false);

  useEffect(() => {
    setPrintDate(new Date().toISOString().split('T')[0]);
  }, []);

  // Search students
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const res = await api.get<any>(
          `/students?q=${encodeURIComponent(searchQuery.trim())}&limit=8`
        );
        const list = res.data || (Array.isArray(res) ? res : []);
        setSearchResults(list);
      } catch {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadStudent = useCallback(async (
    id: string,
    pages: { chargesPage?: number; paymentsPage?: number } = {}
  ) => {
    try {
      setIsLoading(true);
      setError(null);
      const nextPages = {
        chargesPage: pages.chargesPage ?? 1,
        paymentsPage: pages.paymentsPage ?? 1,
      };
      const params = new URLSearchParams({
        ...Object.fromEntries(Object.entries(nextPages).map(([key, value]) => [key, String(value)])),
        pageSize: '20',
      });
      const data = await api.get<StatementResponse>(`/reports/statement/${id}?${params.toString()}`);
      setStudent(data);
      setChargePage(nextPages.chargesPage);
      setPaymentPage(nextPages.paymentsPage);
      setChargePagination(data.chargesPagination);
      setPaymentPagination(data.paymentsPagination);
    } catch (err: any) {
      setError(err?.message || 'تعذر تحميل بيانات كشف حساب الطالب');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialStudentId) {
      loadStudent(initialStudentId);
    }
  }, [initialStudentId, loadStudent]);

  const handlePrint = () => {
    window.print();
  };

  const handleWaiveCharge = async () => {
    if (!waiveTarget || !student) return;
    try {
      setIsWaiving(true);
      setError(null);
      await api.post(`/charges/${waiveTarget.id}/waive`);
      setWaiveTarget(null);
      await loadStudent(student.id, {
        chargesPage: chargePage,
        paymentsPage: paymentPage,
      });
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إعفاء الرسوم'));
    } finally {
      setIsWaiving(false);
    }
  };

  const allCharges = student?.charges || [];
  const activeCharges = allCharges.filter((charge) => charge.status !== 'VOIDED');
  const voidedCharges = allCharges.filter((charge) => charge.status === 'VOIDED');

  return (
    <div className="space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Non-printable Controls */}
      <div className="print:hidden space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">كشف حساب الطالب</h1>
            <p className="mt-1 text-sm text-gray-500">
              الرسوم والدفعات والإعفاءات والرصيد المستحق
            </p>
          </div>

          {student && (
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/reports/attendance?studentId=${student.id}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-bold text-gray-700 hover:bg-gray-50"
              >
                <Calendar className="h-4 w-4" />
                حضور الطالب
              </Link>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة الكشف</span>
              </button>
            </div>
          )}
        </div>

        {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

        {/* Search */}
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-3">
          <label className="block text-xs font-bold text-gray-700">
            دوّر على الطالب
          </label>
          <div className="relative">
            <Search className="w-4 h-4 absolute right-3.5 top-3.5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بالاسم أو رقم الطالب أو الموبايل..."
              className="min-h-11 w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-4 pr-10 text-sm font-medium outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
            />
          </div>

          {searchResults.length > 0 && (
            <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white shadow-lg overflow-hidden max-h-48 overflow-y-auto">
              {searchResults.map((stu) => (
                <button
                  key={stu.id}
                  type="button"
                  onClick={() => {
                    setStudent(stu);
                    setSearchQuery('');
                    setSearchResults([]);
                    loadStudent(stu.id);
                  }}
                  className="w-full text-right p-3 hover:bg-blue-50/50 flex flex-wrap items-center justify-between gap-2 text-xs transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono font-bold text-gray-600">
                      #{stu.studentNumber}
                    </span>
                    <span className="font-bold text-gray-900 break-words">{stu.fullName}</span>
                  </div>
                  <span className="text-blue-600 font-bold">عرض الكشف ←</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Printable Statement Document */}
      {isLoading ? (
        <div className="py-16 text-center text-gray-400">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <span>جاري تجهيز كشف الحساب...</span>
        </div>
      ) : student ? (
        <div className="bg-white p-4 sm:p-8 lg:p-12 rounded-3xl border border-gray-200 shadow-xs print:border-none print:shadow-none print:p-0 space-y-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:justify-between items-start gap-4 border-b border-gray-200 pb-6">
            <div>
              <h2 className="text-2xl font-black text-gray-900">كشف حساب طالب</h2>
              <p className="text-xs text-gray-500 mt-1 font-mono">
                تاريخ الطباعة: {printDate}
              </p>
            </div>
            <div className="text-left font-mono">
              <span className="text-xs text-gray-400">رقم الطالب</span>
              <div className="text-xl font-black text-blue-600">
                #{student.studentNumber}
              </div>
              {student.deletedAt && (
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold font-sans">
                  محذوف من السجل النشط
                </span>
              )}
            </div>
          </div>

          {/* Student Info Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-5 bg-gray-50 rounded-2xl text-xs print:bg-white print:border print:border-gray-200">
            <div>
              <span className="text-gray-400 block mb-0.5">اسم الطالب:</span>
              <span className="font-bold text-gray-900 text-sm">{student.fullName}</span>
            </div>
            <div>
              <span className="text-gray-400 block mb-0.5">المستوى الحالي:</span>
              <span className="font-semibold text-gray-800">
                {student.currentLevel?.name || '-'}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block mb-0.5">تاريخ الالتحاق:</span>
              <span className="font-semibold text-gray-800 font-mono">
                {student.enrollmentDate}
              </span>
            </div>
            <div>
              <span className="text-gray-400 block mb-0.5">هاتف ولي الأمر:</span>
              <span className="font-semibold text-gray-800 font-mono">
                {student.guardianPhone || '-'}
              </span>
            </div>
            {student.deletedAt && (
              <div>
                <span className="text-gray-400 block mb-0.5">حالة السجل:</span>
                <span className="inline-block px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold">
                  محذوف من السجل النشط
                </span>
              </div>
            )}
          </div>

          {/* Financial Summary */}
          <div className="grid min-w-0 grid-cols-2 gap-3 text-center sm:grid-cols-3 sm:gap-4">
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100">
              <span className="text-xs text-gray-500 block mb-1">المطلوب</span>
              <span className="text-xl font-black text-gray-900 font-mono">
                {formatEGP(student.totalCharged ?? 0)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100 text-emerald-800">
              <span className="text-xs text-emerald-600 block mb-1">المدفوع</span>
              <span className="text-xl font-black text-emerald-700 font-mono">
                {formatEGP(student.totalPaid ?? 0)}
              </span>
            </div>
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-rose-800">
              <span className="text-xs text-rose-600 block mb-1">الرصيد المتبقي</span>
              <span className="text-xl font-black text-rose-700 font-mono">
                {formatEGP(student.outstandingBalance ?? 0)}
              </span>
            </div>
          </div>

          {/* Charges Table */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
                <Receipt className="w-4 h-4 text-blue-600" />
                <span>الرسوم والمستحقات</span>
              </h3>
              <span className="text-xs text-gray-500">{activeCharges.length} رسم</span>
            </div>
              <div className="space-y-2 md:hidden print:hidden">
                {activeCharges.length === 0 ? (
                  <p className="py-4 text-center text-sm text-gray-500">مفيش رسوم متسجلة.</p>
                ) : activeCharges.map((charge) => (
                  <article key={charge.id} className="min-w-0 rounded-xl border border-gray-200 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-gray-900">{charge.subjectName || charge.subject?.name || '-'}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          <span className="font-mono">{charge.month}</span> · {charge.type === 'SUBSCRIPTION' ? 'اشتراك' : 'حصة'}
                        </p>
                      </div>
                      <strong className="shrink-0 font-mono text-sm text-gray-900">{formatEGP(charge.amount)}</strong>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2 py-1 text-xs font-bold ${
                        charge.status === 'PAID'
                          ? 'bg-emerald-50 text-emerald-700'
                          : charge.status === 'UNPAID'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-purple-50 text-purple-700'
                      }`}>
                        {charge.status === 'PAID' ? 'مدفوع' : charge.status === 'UNPAID' ? 'مستحق' : 'معفى'}
                      </span>
                      {charge.status === 'UNPAID' && (
                        <button
                          type="button"
                          onClick={() => setWaiveTarget({ id: charge.id, month: charge.month })}
                          className="min-h-10 rounded-lg bg-purple-50 px-3 text-xs font-bold text-purple-700"
                        >
                          إعفاء
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-right text-xs border border-gray-200 rounded-xl overflow-hidden">
              <thead className="bg-gray-100 text-gray-700 font-bold">
                <tr>
                  <th className="py-2.5 px-2 sm:px-3">الشهر</th>
                  <th className="py-2.5 px-2 sm:px-3">المادة</th>
                  <th className="py-2.5 px-2 sm:px-3 hidden sm:table-cell print:table-cell">نوع الرسم</th>
                  <th className="py-2.5 px-2 sm:px-3">المبلغ</th>
                  <th className="py-2.5 px-2 sm:px-3 hidden md:table-cell print:table-cell">المصدر</th>
                  <th className="py-2.5 px-2 sm:px-3">الحالة</th>
                  <th className="py-2.5 px-2 sm:px-3 print:hidden">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {activeCharges.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-4 text-center text-gray-400">
                      لا توجد رسوم نشطة
                    </td>
                  </tr>
                ) : (
                  activeCharges.map((c) => (
                    <tr key={c.id}>
                      <td className="py-2 px-2 sm:px-3 font-mono font-semibold whitespace-nowrap">{c.month}</td>
                      <td className="py-2 px-2 sm:px-3 font-bold text-gray-700">
                        {c.subjectName || c.subject?.name || '-'}
                      </td>
                      <td className="py-2 px-2 sm:px-3 print:hidden hidden sm:table-cell">
                        {c.type === 'SUBSCRIPTION' ? 'اشتراك شهري' : 'حصة منفردة'}
                      </td>
                      <td className="py-2 px-2 sm:px-3 font-bold font-mono whitespace-nowrap">{formatEGP(c.amount)}</td>
                      <td className="py-2 px-2 sm:px-3 hidden md:table-cell print:table-cell">
                        {c.source === 'ATTENDANCE' ? 'حضور حصة' : 'تأكيد شهري'}
                      </td>
                      <td className="py-2 px-2 sm:px-3 font-bold whitespace-nowrap">
                        {c.status === 'PAID' && <span className="text-green-700">مسدد</span>}
                        {c.status === 'UNPAID' && <span className="text-rose-600">غير مسدد</span>}
                        {c.status === 'WAIVED' && <span className="text-purple-600">معفى</span>}
                      </td>
                      <td className="py-2 px-2 sm:px-3">
                        {c.status === 'UNPAID' && (
                          <button
                            type="button"
                            onClick={() => setWaiveTarget({ id: c.id, month: c.month })}
                            className="whitespace-nowrap px-2 py-1 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 font-bold"
                          >
                            إعفاء
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
            {voidedCharges.length > 0 && (
              <details className="rounded-xl border border-gray-200 bg-gray-50">
                <summary className="min-h-11 cursor-pointer px-4 py-3 text-xs font-bold text-gray-600">
                  عرض الرسوم الملغاة ({voidedCharges.length})
                </summary>
                <div className="divide-y divide-gray-200 border-t border-gray-200 px-4">
                  {voidedCharges.map((charge) => (
                    <div key={charge.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                      <span className="font-semibold text-gray-600">
                        {charge.month} · {charge.subjectName || charge.subject?.name || '-'} ·{' '}
                        {charge.type === 'SUBSCRIPTION' ? 'اشتراك شهري' : 'حصة منفردة'}
                      </span>
                      <span className="font-mono font-bold text-gray-500">{formatEGP(charge.amount)}</span>
                      <span className="rounded-full bg-gray-200 px-2 py-1 font-bold text-gray-600">ملغي</span>
                    </div>
                  ))}
                </div>
              </details>
            )}
            {chargePagination.total > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                <span className="text-xs text-gray-500">
                  {(chargePage - 1) * 20 + 1}–{Math.min(chargePage * 20, chargePagination.total)} من {chargePagination.total}
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={chargePage <= 1 || isLoading} onClick={() => student && loadStudent(student.id, { chargesPage: chargePage - 1, paymentsPage: paymentPage })} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">السابق</button>
                  <span className="text-xs font-bold">{chargePage} / {chargePagination.totalPages}</span>
                  <button type="button" disabled={chargePage >= chargePagination.totalPages || isLoading} onClick={() => student && loadStudent(student.id, { chargesPage: chargePage + 1, paymentsPage: paymentPage })} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">التالي</button>
                </div>
              </div>
            )}
          </div>

          {/* Payments Table */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-gray-900 flex items-center gap-1.5">
              <Banknote className="w-4 h-4 text-emerald-600" />
              <span>المدفوعات المسددة</span>
            </h3>
            <div className="space-y-2 md:hidden print:hidden">
              {!student.paymentGroups || student.paymentGroups.length === 0 ? (
                <p className="py-4 text-center text-sm text-gray-500">مفيش دفعات متسجلة.</p>
              ) : student.paymentGroups.map((payment) => (
                <article key={payment.id} className="min-w-0 rounded-xl border border-gray-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-gray-900">{payment.subject?.name || '-'}</p>
                      <p className="mt-1 font-mono text-xs text-gray-500">{payment.receivedOn}</p>
                    </div>
                    <strong className="shrink-0 font-mono text-sm text-emerald-700">{formatEGP(payment.totalAmount)}</strong>
                  </div>
                  <span className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-bold ${
                    payment.isVoided ? 'bg-gray-100 text-gray-600' : 'bg-emerald-50 text-emerald-700'
                  }`}>
                    {payment.isVoided ? 'ملغاة' : 'مؤكدة'}
                  </span>
                </article>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-right text-xs border border-gray-200 rounded-xl overflow-hidden">
              <thead className="bg-gray-100 text-gray-700 font-bold">
                <tr>
                  <th className="py-2.5 px-2 sm:px-3">تاريخ الاستلام</th>
                  <th className="py-2.5 px-2 sm:px-3">المادة</th>
                  <th className="py-2.5 px-2 sm:px-3">المبلغ الإجمالي</th>
                  <th className="py-2.5 px-2 sm:px-3 hidden sm:table-cell">المستلم</th>
                  <th className="py-2.5 px-2 sm:px-3">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {!student.paymentGroups || student.paymentGroups.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-gray-400">
                      لا توجد مدفوعات مسجلة
                    </td>
                  </tr>
                ) : (
                  student.paymentGroups.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2 px-2 sm:px-3 font-mono font-semibold whitespace-nowrap">{p.receivedOn}</td>
                      <td className="py-2 px-2 sm:px-3 font-bold text-gray-700">{p.subject?.name || '-'}</td>
                      <td className="py-2 px-2 sm:px-3 font-bold text-emerald-700 font-mono whitespace-nowrap">
                        {formatEGP(p.totalAmount)}
                      </td>
                      <td className="py-2 px-2 sm:px-3 hidden sm:table-cell">{p.recordedBy?.name || p.user?.name || '-'}</td>
                      <td className="py-2 px-2 sm:px-3 font-bold whitespace-nowrap">
                        {p.isVoided ? (
                          <span className="text-gray-400 line-through">ملغاة</span>
                        ) : (
                          <span className="text-green-700">مؤكدة</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            </div>
            {paymentPagination.total > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                <span className="text-xs text-gray-500">
                  {(paymentPage - 1) * 20 + 1}–{Math.min(paymentPage * 20, paymentPagination.total)} من {paymentPagination.total}
                </span>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={paymentPage <= 1 || isLoading} onClick={() => student && loadStudent(student.id, { chargesPage: chargePage, paymentsPage: paymentPage - 1 })} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">السابق</button>
                  <span className="text-xs font-bold">{paymentPage} / {paymentPagination.totalPages}</span>
                  <button type="button" disabled={paymentPage >= paymentPagination.totalPages || isLoading} onClick={() => student && loadStudent(student.id, { chargesPage: chargePage, paymentsPage: paymentPage + 1 })} className="min-h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:opacity-50">التالي</button>
                </div>
              </div>
            )}
          </div>

        </div>
      ) : (
        <div className="bg-white p-12 text-center rounded-2xl border border-gray-200 text-gray-400 text-sm">
          دوّر على الطالب واختاره عشان تعرض كشف حسابه.
        </div>
      )}
      <ConfirmModal
        isOpen={!!waiveTarget}
        title="إعفاء من الرسوم"
        message={
          waiveTarget
            ? `هل تريد إعفاء الطالب من رسوم شهر (${waiveTarget.month})؟ سيتم استبعاد الرسم من الرصيد المستحق.`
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

export default function StatementReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center py-24">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <StatementReportContent />
    </Suspense>
  );
}

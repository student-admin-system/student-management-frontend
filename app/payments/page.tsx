'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { Student, Charge } from '@/lib/types';
import { getArabicErrorMessage } from '@/lib/errors';
import { formatEGP } from '@/lib/format';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import {
  Search,
  AlertCircle,
  Calendar,
  History,
  Receipt,
  Check,
  Sparkles,
  Layers,
} from 'lucide-react';

function PaymentsContent() {
  const { isAdmin } = useAuth();
  useProtected();
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get('studentId');

  // Mode: Settlement of unpaid charges vs Standalone monthly subscription payment
  const [activeTab, setActiveTab] = useState<'settlement' | 'subscription'>('settlement');

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [unpaidCharges, setUnpaidCharges] = useState<Charge[]>([]);
  const [selectedChargeIds, setSelectedChargeIds] = useState<Set<string>>(new Set());
  // A receipt may only bundle charges of a single subject.
  const [settlementSubjectId, setSettlementSubjectId] = useState('');
  const [subscriptionSubjectId, setSubscriptionSubjectId] = useState('');

  // Payment form states
  const [receivedOn, setReceivedOn] = useState('');
  const [subMonth, setSubMonth] = useState('');
  const [subFee, setSubFee] = useState<{ subscriptionFee?: number; perLessonFee?: number } | null>(null);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setReceivedOn(today);
    setSubMonth(today.slice(0, 7));
  }, []);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentConfirmation, setPaymentConfirmation] = useState<'settlement' | 'subscription' | null>(null);
  const paymentInFlight = useRef(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(!!initialStudentId);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Void payment group state
  const [voidPaymentGroupId, setVoidPaymentGroupId] = useState<string | null>(null);
  const [isVoiding, setIsVoiding] = useState(false);

  // Waive unpaid charge(s) state
  const [waiveTarget, setWaiveTarget] = useState<{
    chargeIds: string[];
    subjectName: string;
    totalAmount: number;
    scope: 'single' | 'subject';
  } | null>(null);
  const [isWaiving, setIsWaiving] = useState(false);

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

  // Load student charges & payment history
  const loadStudentData = useCallback(async (studentId: string) => {
    try {
      setIsLoadingDetails(true);
      setError(null);
      const studentData = await api.get<Student>(`/students/${studentId}`);
      setSelectedStudent(studentData);

      // Filter unpaid charges (each receipt is scoped to one subject)
      const unpaid = (studentData.charges || []).filter((c) => c.status === 'UNPAID');
      setUnpaidCharges(unpaid);

      const firstSubjectId = unpaid.find((c) => c.subjectId)?.subjectId || '';
      setSettlementSubjectId(firstSubjectId);
      const currentSubjects = studentData.currentSubjects || [];
      setSubscriptionSubjectId(
        currentSubjects.some((subject) => subject.subjectId === firstSubjectId)
          ? firstSubjectId
          : currentSubjects[0]?.subjectId || ''
      );

      // Pre-select all unpaid charges of the first subject
      setSelectedChargeIds(
        new Set(unpaid.filter((c) => c.subjectId === firstSubjectId).map((c) => c.id))
      );
    } catch (err: any) {
      setError(err?.message || 'تعذر تحميل بيانات الطالب والرسوم');
    } finally {
      setIsLoadingDetails(false);
    }
  }, []);

  // Fetch effective fee for the selected subscription subject
  useEffect(() => {
    if (!selectedStudent || activeTab !== 'subscription' || !subMonth || !subscriptionSubjectId)
      return;
    const levelId = selectedStudent.currentLevel?.id || selectedStudent.levelId;
    if (!levelId) return;

    api.get<any>(
      `/fees/effective?levelId=${levelId}&subjectId=${subscriptionSubjectId}&month=${subMonth}`
    )
      .then((fee) => setSubFee(fee))
      .catch(() => setSubFee(null));
  }, [selectedStudent, activeTab, subMonth, subscriptionSubjectId]);

  // Check URL param on mount
  useEffect(() => {
    if (initialStudentId) {
      loadStudentData(initialStudentId);
    }
  }, [initialStudentId, loadStudentData]);

  // Select student from search
  const handleSelectStudent = (s: Student) => {
    setSelectedStudent(s);
    setSearchQuery('');
    setSearchResults([]);
    loadStudentData(s.id);
  };

  // Toggle charge selection
  const handleToggleCharge = (id: string) => {
    const next = new Set(selectedChargeIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedChargeIds(next);
  };

  // Subjects that currently have unpaid charges (a receipt cannot mix subjects).
  const settlementSubjects = useMemo(() => {
    const map = new Map<string, string>();
    unpaidCharges.forEach((charge) => {
      if (charge.subjectId) {
        map.set(
          charge.subjectId,
          charge.subjectName || charge.subject?.name || 'مادة'
        );
      }
    });
    return Array.from(map, ([id, name]) => ({ id, name }));
  }, [unpaidCharges]);

  const visibleUnpaidCharges = useMemo(
    () =>
      settlementSubjectId
        ? unpaidCharges.filter((charge) => charge.subjectId === settlementSubjectId)
        : unpaidCharges,
    [unpaidCharges, settlementSubjectId]
  );

  const visibleUnpaidTotal = useMemo(
    () =>
      visibleUnpaidCharges.reduce((sum, charge) => sum + Number(charge.amount || 0), 0),
    [visibleUnpaidCharges]
  );

  const selectedSettlementSubjectName =
    settlementSubjects.find((subject) => subject.id === settlementSubjectId)?.name ||
    visibleUnpaidCharges[0]?.subjectName ||
    visibleUnpaidCharges[0]?.subject?.name ||
    'المادة';

  const subscriptionSubjects = selectedStudent?.currentSubjects || [];

  const handleSettlementSubjectChange = (subjectId: string) => {
    setSettlementSubjectId(subjectId);
    setSelectedChargeIds(
      new Set(
        unpaidCharges
          .filter((charge) => charge.subjectId === subjectId)
          .map((charge) => charge.id)
      )
    );
  };

  // Calculate selected total
  const selectedTotal = visibleUnpaidCharges
    .filter((c) => selectedChargeIds.has(c.id))
    .reduce((sum, c) => sum + Number(c.amount || 0), 0);

  // Check if month is locked to PER_LESSON or has active per-lesson charges
  const currentMonthBillingState = selectedStudent?.billingStates?.find(
    (b) => b.month === subMonth && b.subjectId === subscriptionSubjectId
  );
  const isLockedPerLesson =
    !!currentMonthBillingState?.isConfirmed &&
    (currentMonthBillingState.method === 'PER_LESSON' ||
      (currentMonthBillingState as any).billingMethod === 'PER_LESSON');
  const hasPerLessonCharges =
    !!selectedStudent?.charges?.some(
      (c) =>
        c.subjectId === subscriptionSubjectId &&
        (c.month === subMonth || (c as any).billedMonth === subMonth) &&
        c.type === 'PER_LESSON' &&
        c.status !== 'VOIDED'
    );
  const isPerLessonBlocked = isLockedPerLesson || hasPerLessonCharges;
  const isSubscriptionWaived = !!selectedStudent?.charges?.some(
    (c) =>
      c.subjectId === subscriptionSubjectId &&
      c.month === subMonth &&
      c.type === 'SUBSCRIPTION' &&
      c.status === 'WAIVED'
  );

  // Record settlement payment (FR-PAY-01, BR-03, BR-24)
  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    if (selectedStudent.deletedAt) {
      setError('لا يمكن تسجيل دفعة لطالب محذوف من السجل النشط');
      return;
    }
    if (selectedChargeIds.size === 0) {
      setError('يرجى تحديد بند رسوم واحد على الأقل للسداد');
      return;
    }
    const selectedCharges = unpaidCharges.filter((c) => selectedChargeIds.has(c.id));
    const selectedSubjectIds = new Set(
      selectedCharges.map((c) => c.subjectId).filter((id): id is string => !!id)
    );
    if (selectedSubjectIds.size > 1) {
      setError('لا يمكن دمج رسوم مواد مختلفة في دفعة واحدة؛ يرجى اختيار رسوم مادة واحدة فقط');
      return;
    }

    setPaymentConfirmation('settlement');
  };

  // Record Standalone Subscription Payment (SRS v2.0 - POST /api/payments/subscription)
  const handleRecordSubscriptionPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    if (selectedStudent.deletedAt) {
      setError('لا يمكن تسجيل اشتراك لطالب محذوف من السجل النشط');
      return;
    }
    if (!subMonth) {
      setError('يرجى تحديد الشهر المراد سداد اشتراكه');
      return;
    }
    if (!subscriptionSubjectId) {
      setError('يرجى اختيار المادة الدراسية المراد سداد اشتراكها');
      return;
    }

    if (isSubscriptionWaived) {
      setError('تم إعفاء اشتراك هذا الشهر، ولا يمكن تسجيل سداد له أو إلغاء الإعفاء');
      return;
    }

    if (isPerLessonBlocked) {
      setError(
        `طريقة المحاسبة لهذا الطالب معتمدة بنظام الحصة الواحدة لشهر (${subMonth}). لا يمكن تسجيل اشتراك شهري لهذا الشهر؛ يمكن للمدير تغيير طريقة المحاسبة من ملف الطالب إذا كان ذلك مناسباً.`
      );
      return;
    }

    setPaymentConfirmation('subscription');
  };

  const handleConfirmPayment = async () => {
    if (!selectedStudent || !paymentConfirmation || paymentInFlight.current) return;
    paymentInFlight.current = true;
    try {
      setIsSubmitting(true);
      setError(null);
      setSuccess(null);

      if (paymentConfirmation === 'settlement') {
        await api.post('/payments', {
          studentId: selectedStudent.id,
          chargeIds: Array.from(selectedChargeIds),
          receivedOn,
        });
        setSuccess(`تم تسجيل دفعة بقيمة ${formatEGP(selectedTotal)} بنجاح`);
      } else {
        const res = await api.post<any>('/payments/subscription', {
          studentId: selectedStudent.id,
          subjectId: subscriptionSubjectId,
          month: subMonth,
          receivedOn,
        });
        const amount = res.charge?.amount || subFee?.subscriptionFee || '';
        setSuccess(
          `تم سداد وتفعيل الاشتراك الشهري لمادة (${
            subscriptionSubjects.find((subject) => subject.subjectId === subscriptionSubjectId)?.name || ''
          }) لشهر (${subMonth}) بنجاح بقيمة ${formatEGP(amount)}`
        );
        setSubFee(null);
      }

      setPaymentConfirmation(null);
      setSelectedStudent(null);
      setUnpaidCharges([]);
      setSelectedChargeIds(new Set());
      setSearchQuery('');
      setSearchResults([]);
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر تسجيل الدفعة'));
    } finally {
      paymentInFlight.current = false;
      setIsSubmitting(false);
    }
  };

  // Waive one unpaid charge or all unpaid charges of the selected subject (BR-22)
  const handleWaiveCharges = async () => {
    if (!waiveTarget || !selectedStudent) return;
    const target = waiveTarget;
    if (selectedStudent.deletedAt) {
      setError('لا يمكن إعفاء رسوم لطالب محذوف من السجل النشط');
      return;
    }
    try {
      setIsWaiving(true);
      setError(null);
      setSuccess(null);
      let firstError: unknown = null;
      let allSucceeded = true;
      for (const chargeId of target.chargeIds) {
        try {
          await api.post(`/charges/${chargeId}/waive`);
        } catch (err) {
          allSucceeded = false;
          if (!firstError) firstError = err;
        }
      }
      await loadStudentData(selectedStudent.id);
      setWaiveTarget(null);
      if (allSucceeded) {
        setSuccess(
          target.scope === 'subject'
            ? `تم إعفاء جميع الرسوم غير المسددة لمادة (${target.subjectName}) بإجمالي ${formatEGP(
                target.totalAmount
              )} بنجاح`
            : `تم إعفاء الرسم المحدد لمادة (${target.subjectName}) بقيمة ${formatEGP(
                target.totalAmount
              )} بنجاح`
        );
      } else {
        setError(
          getArabicErrorMessage(firstError, 'تعذر إعفاء بعض الرسوم المحددة؛ يرجى المحاولة مرة أخرى')
        );
      }
    } finally {
      setIsWaiving(false);
    }
  };

  // Void payment group (BR-07, FR-PAY-06)
  const handleVoidPaymentGroup = async () => {
    if (!voidPaymentGroupId) return;
    try {
      setIsVoiding(true);
      setError(null);
      await api.post(`/payments/groups/${voidPaymentGroupId}/void`);
      setSuccess('تم إلغاء الدفعة وتحديث حالة الرسوم المرتبطة بها');
      setVoidPaymentGroupId(null);
      if (selectedStudent) loadStudentData(selectedStudent.id);
    } catch (err: any) {
      setError(err?.message || 'تعذر إلغاء الدفعة');
    } finally {
      setIsVoiding(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">تسجيل المدفوعات والتحصيل</h1>
        <p className="text-sm text-gray-500 mt-1">
          سداد الرسوم المتأخرة، أو تسجيل سداد اشتراك شهري جديد مباشرة خارج شاشة الحضور (SRS v2.0)
        </p>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {initialStudentId && isLoadingDetails && !selectedStudent ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center gap-3 rounded-2xl border border-blue-100 bg-white p-8 text-sm font-bold text-gray-700 shadow-xs"
        >
          <span
            aria-hidden="true"
            className="h-6 w-6 animate-spin rounded-full border-3 border-blue-600 border-t-transparent"
          />
          <span>جاري تحميل بيانات الطالب...</span>
        </div>
      ) : (
      /* Student Search Card */
      <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
        <label className="block text-sm font-bold text-gray-800">
          البحث عن الطالب (بالاسم أو رقم الطالب أو الهاتف)
        </label>
        <div className="relative">
          <Search className="w-5 h-5 absolute right-4 top-3.5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث لاختيار الطالب..."
            className="w-full pr-12 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600 transition-all font-medium"
          />
        </div>

        {/* Search Results */}
        {isSearching && (
          <div className="text-xs text-gray-500 py-2">جاري البحث...</div>
        )}

        {searchResults.length > 0 && (
          <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white shadow-lg overflow-hidden max-h-60 overflow-y-auto">
            {searchResults.map((stu) => (
              <button
                key={stu.id}
                type="button"
                onClick={() => handleSelectStudent(stu)}
                className="w-full text-right p-3 hover:bg-blue-50/50 flex items-center justify-between text-sm transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-lg text-xs">
                    #{stu.studentNumber}
                  </span>
                  <span className="font-bold text-gray-900">{stu.fullName}</span>
                  {stu.combination && (
                    <span className="text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                      {stu.combination}
                    </span>
                  )}
                </div>
                <span className="text-xs text-blue-600 font-bold">اختيار الطالب ←</span>
              </button>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Selected Student Details & Payment Workflow */}
      {selectedStudent && (
        <div className="space-y-6">
          {/* Student Header Info */}
          <div className="bg-gradient-to-l from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="font-mono text-sm bg-white/20 px-2.5 py-0.5 rounded-lg">
                  #{selectedStudent.studentNumber}
                </span>
                <h2 className="text-xl font-bold break-words">{selectedStudent.fullName}</h2>
                {selectedStudent.deletedAt && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-200 text-rose-900 text-[10px] font-bold">
                    محذوف من السجل النشط
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1 break-words">
                المستوى: {selectedStudent.currentLevel?.name || '-'} | هاتف ولي الأمر: {selectedStudent.guardianPhone || 'غير مسجل'}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-400">إجمالي الرسوم المستحقة</span>
              <div className="text-2xl font-extrabold text-amber-400">
                {formatEGP(selectedStudent.outstandingBalance ?? 0)}
              </div>
            </div>
          </div>

          {selectedStudent.deletedAt && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-semibold">
              هذا سجل تاريخي لطالب محذوف من السجل النشط؛ تسجيل دفعات أو اشتراكات جديدة غير متاح.
            </div>
          )}

          {/* Workflow Tabs: Settlement vs Standalone Subscription */}
          <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('settlement')}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-2 min-w-0 ${
                activeTab === 'settlement'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>سداد رسوم مستحقة ({unpaidCharges.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('subscription')}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-2 min-w-0 ${
                activeTab === 'subscription'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                  : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>سداد اشتراك شهري جديد</span>
            </button>
          </div>

          {activeTab === 'settlement' ? (
            /* Settlement Form */
            <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                  <Receipt className="w-5 h-5 text-blue-600" />
                  <span>الرسوم المستحقة غير المسددة ({unpaidCharges.length})</span>
                </h3>

                {/* Received On Date */}
                <div className="flex flex-wrap items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <label className="text-xs font-bold text-gray-700">تاريخ الاستلام:</label>
                  <input
                    type="date"
                    required
                    value={receivedOn}
                    onChange={(e) => setReceivedOn(e.target.value)}
                    className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold outline-hidden focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {settlementSubjects.length > 1 && (
                <div className="flex flex-col gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3 sm:flex-row sm:items-center">
                  <label className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-blue-900">
                    <Layers className="h-4 w-4" />
                    <span>سداد رسوم مادة:</span>
                  </label>
                  <select
                    value={settlementSubjectId}
                    onChange={(e) => handleSettlementSubjectChange(e.target.value)}
                    className="min-h-10 w-full min-w-0 rounded-xl border border-blue-200 bg-white px-3 text-xs font-bold sm:max-w-xs"
                  >
                    {settlementSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[11px] font-semibold text-blue-700">
                    كل دفعة تُسجّل لمادة واحدة فقط
                  </span>
                </div>
              )}

              {unpaidCharges.length === 0 ? (
                <div className="py-8 text-center text-sm text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  لا توجد أي رسوم مستحقة غير مسددة على هذا الطالب حالياً
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleUnpaidCharges.length > 0 && (
                    <div className="flex flex-col gap-3 rounded-xl border border-purple-100 bg-purple-50/60 p-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="min-w-0 text-xs font-semibold leading-relaxed text-purple-900">
                        يمكنك إعفاء رسم واحد أو إعفاء جميع الرسوم غير المسددة لمادة (
                        {selectedSettlementSubjectName}). الإعفاء نهائي ولا يمكن التراجع عنه،
                        ويُستبعد الرسم من الرصيد المستحق.
                      </p>
                      <button
                        type="button"
                        disabled={isWaiving || !!selectedStudent.deletedAt}
                        onClick={() =>
                          setWaiveTarget({
                            chargeIds: visibleUnpaidCharges.map((charge) => charge.id),
                            subjectName: selectedSettlementSubjectName,
                            totalAmount: visibleUnpaidTotal,
                            scope: 'subject',
                          })
                        }
                        className="min-h-10 shrink-0 rounded-xl bg-purple-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-purple-700 disabled:opacity-50 cursor-pointer"
                      >
                        إعفاء كل رسوم المادة ({visibleUnpaidCharges.length})
                      </button>
                    </div>
                  )}

                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-right text-sm">
                      <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
                        <tr>
                          <th className="py-3 px-4 w-12 text-center">
                            <input
                              type="checkbox"
                              checked={
                                visibleUnpaidCharges.length > 0 &&
                                selectedChargeIds.size === visibleUnpaidCharges.length
                              }
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedChargeIds(
                                    new Set(visibleUnpaidCharges.map((c) => c.id))
                                  );
                                } else {
                                  setSelectedChargeIds(new Set());
                                }
                              }}
                              className="w-4 h-4 text-blue-600 rounded-sm cursor-pointer"
                            />
                          </th>
                          <th className="py-3 px-4">الشهر</th>
                          <th className="py-3 px-4">المادة</th>
                          <th className="py-3 px-4">نوع الرسم</th>
                          <th className="py-3 px-4">المبلغ</th>
                          <th className="py-3 px-4">تاريخ الاستحقاق</th>
                          <th className="py-3 px-4 text-center">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {visibleUnpaidCharges.map((charge) => {
                          const isChecked = selectedChargeIds.has(charge.id);
                          return (
                            <tr
                              key={charge.id}
                              onClick={() => handleToggleCharge(charge.id)}
                              className={`cursor-pointer transition-colors ${
                                isChecked ? 'bg-blue-50/50' : 'hover:bg-gray-50/50'
                              }`}
                            >
                              <td className="py-3 px-4 text-center">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {}}
                                  className="w-4 h-4 text-blue-600 rounded-sm cursor-pointer"
                                />
                              </td>
                              <td className="py-3 px-4 font-mono font-bold text-gray-700">
                                {charge.month}
                              </td>
                              <td className="py-3 px-4 text-xs font-bold text-gray-800">
                                {charge.subjectName || charge.subject?.name || '-'}
                              </td>
                              <td className="py-3 px-4 font-medium">
                                <span className="px-2 py-0.5 rounded-lg bg-gray-100 text-xs font-semibold">
                                  {charge.type === 'SUBSCRIPTION' ? 'اشتراك شهري' : 'حصة منفردة'}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-bold text-emerald-600 font-mono">
                                {formatEGP(charge.amount)}
                              </td>
                              <td className="py-3 px-4 text-xs text-gray-500">
                                {charge.createdAt?.split('T')[0] || '-'}
                              </td>
                              <td className="py-3 px-4 text-center">
                                <button
                                  type="button"
                                  disabled={isWaiving || !!selectedStudent.deletedAt}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setWaiveTarget({
                                      chargeIds: [charge.id],
                                      subjectName:
                                        charge.subjectName ||
                                        charge.subject?.name ||
                                        selectedSettlementSubjectName,
                                      totalAmount: Number(charge.amount || 0),
                                      scope: 'single',
                                    });
                                  }}
                                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-700 transition-colors hover:bg-purple-100 disabled:opacity-40 cursor-pointer"
                                >
                                  إعفاء
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden space-y-3">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedChargeIds(
                            selectedChargeIds.size === visibleUnpaidCharges.length
                              ? new Set()
                              : new Set(visibleUnpaidCharges.map((charge) => charge.id))
                          )
                        }
                        className="text-xs font-bold text-blue-700 px-3 py-2 rounded-lg bg-blue-50"
                      >
                        {selectedChargeIds.size === visibleUnpaidCharges.length
                          ? 'إلغاء تحديد الكل'
                          : 'تحديد الكل'}
                      </button>
                    </div>
                    {visibleUnpaidCharges.map((charge) => (
                      <label
                        key={charge.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${
                          selectedChargeIds.has(charge.id)
                            ? 'bg-blue-50 border-blue-200'
                            : 'bg-white border-gray-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedChargeIds.has(charge.id)}
                          onChange={() => handleToggleCharge(charge.id)}
                          className="mt-1 w-4 h-4 shrink-0 text-blue-600 rounded-sm cursor-pointer"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono font-bold text-gray-800">{charge.month}</span>
                            <span className="font-bold text-emerald-700 font-mono whitespace-nowrap">
                              {formatEGP(charge.amount)}
                            </span>
                          </div>
                          <div className="flex flex-wrap justify-between gap-2 text-xs text-gray-500">
                            <span>{charge.type === 'SUBSCRIPTION' ? 'اشتراك شهري' : 'حصة منفردة'}</span>
                            <span>{charge.subjectName || charge.subject?.name || '-'}</span>
                            <span>الاستحقاق: {charge.createdAt?.split('T')[0] || '-'}</span>
                          </div>
                          <button
                            type="button"
                            disabled={isWaiving || !!selectedStudent.deletedAt}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setWaiveTarget({
                                chargeIds: [charge.id],
                                subjectName:
                                  charge.subjectName ||
                                  charge.subject?.name ||
                                  selectedSettlementSubjectName,
                                totalAmount: Number(charge.amount || 0),
                                scope: 'single',
                              });
                            }}
                            className="mt-2 min-h-10 w-full rounded-lg bg-purple-50 px-3 text-xs font-bold text-purple-700 transition-colors hover:bg-purple-100 disabled:opacity-40 cursor-pointer"
                          >
                            إعفاء هذا الرسم
                          </button>
                        </div>
                      </label>
                    ))}
                  </div>

                  {/* Summary & Submit */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pt-4 border-t border-gray-100">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm">
                      <span className="text-gray-500">البنود المحددة:</span>
                      <span className="font-bold text-gray-900">{selectedChargeIds.size} بند</span>
                      <span className="text-gray-300">|</span>
                      <span className="text-gray-500">إجمالي المبلغ المطلوب:</span>
                      <span className="font-extrabold text-lg text-emerald-600 font-mono">
                        {formatEGP(selectedTotal)}
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting || selectedChargeIds.size === 0 || !!selectedStudent.deletedAt}
                      className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>تأكيد استلام الدفعة ({formatEGP(selectedTotal)})</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          ) : (
            /* Standalone Monthly Subscription Form (SRS v2.0) */
            <form onSubmit={handleRecordSubscriptionPayment} className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 sm:p-6 space-y-6">
              <div className="border-b border-gray-100 pb-4">
                <h3 className="font-bold text-gray-900 text-base flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                  <span>سداد اشتراك شهري جديد (خارج تسجيل الحضور)</span>
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  يقوم هذا الإجراء بقفل نظام محاسبة الطالب للشهر المختار على نظام (اشتراك شهري)، وإنشاء رسم الاشتراك وتسجيل سداده فورياً.
                </p>
              </div>

              {isPerLessonBlocked && (
                <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-amber-950 space-y-1">
                  <div className="flex items-center gap-2 font-bold text-amber-900 text-sm">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                    <span>لا يمكن تسجيل اشتراك شهري لشهر ({subMonth})</span>
                  </div>
                  <p className="text-xs text-amber-800 mr-7 leading-relaxed">
                    طريقة المحاسبة لهذا الطالب مسجلة ومقفلة بنظام <strong>(الحصة الواحدة)</strong> لهذا الشهر لوجود حضور أو رسوم حصص مسجلة مسبقاً.
                    ولا يمكن تسجيل اشتراك شهري لنفس الشهر. (ملاحظة: إذا كان هناك استثناء، يمكن للمدير فقط إعادة ضبط طريقة الدفع للشهر من صفحة ملف الطالب).
                  </p>
                </div>
              )}

              {isSubscriptionWaived && (
                <div role="alert" className="p-4 bg-purple-50 border border-purple-200 rounded-2xl text-purple-900 text-sm">
                  تم إعفاء اشتراك شهر ({subMonth})؛ لن يظهر هذا الشهر كرسوم قابلة للسداد، ولا يمكن إلغاء الإعفاء من شاشة السداد.
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">المادة الدراسية:</label>
                  <select
                    required
                    value={subscriptionSubjectId}
                    onChange={(e) => setSubscriptionSubjectId(e.target.value)}
                    disabled={subscriptionSubjects.length === 0}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-emerald-600 outline-hidden disabled:opacity-60"
                  >
                    {subscriptionSubjects.length === 0 ? (
                      <option value="">لا توجد مواد مسجلة</option>
                    ) : (
                      subscriptionSubjects.map((subject) => (
                        <option key={subject.subjectId} value={subject.subjectId}>
                          {subject.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">الشهر المراد سداده (YYYY-MM):</label>
                  <input
                    type="month"
                    required
                    value={subMonth}
                    onChange={(e) => setSubMonth(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-emerald-600 outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">تاريخ استلام الدفعة:</label>
                  <input
                    type="date"
                    required
                    value={receivedOn}
                    onChange={(e) => setReceivedOn(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-emerald-600 outline-hidden"
                  />
                </div>
              </div>

              {subFee && !isSubscriptionWaived && (
                <div className={`p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border ${
                  isPerLessonBlocked
                    ? 'bg-gray-50 border-gray-200'
                    : 'bg-emerald-50 border-emerald-200'
                }`}>
                  <div>
                    <div className="text-xs text-gray-700 font-bold">قيمة الاشتراك الشهري لهذه المادة:</div>
                    <div className="text-xl font-extrabold text-emerald-700 font-mono mt-0.5">
                      {formatEGP(subFee.subscriptionFee)}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting || isPerLessonBlocked || !!selectedStudent.deletedAt || !subscriptionSubjectId}
                    className={`px-6 py-2.5 font-bold rounded-xl transition-all flex items-center gap-2 ${
                      isPerLessonBlocked
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-300'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/20 cursor-pointer disabled:opacity-50'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {isSubmitting
                        ? 'جاري السداد...'
                        : isPerLessonBlocked
                        ? 'محظور (نظام بالحصة)'
                        : 'سداد وتفعيل الاشتراك'}
                    </span>
                  </button>
                </div>
              )}
            </form>
          )}

          {/* Payment History Card (BR-07, FR-PAY-06) */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-gray-900 flex items-center gap-2">
                <History className="w-5 h-5 text-gray-600" />
                <span>سجل دفعات الطالب السابقة</span>
              </h3>
              <span className="text-xs text-gray-500">
                {selectedStudent.paymentGroups?.length || 0} دفعة
              </span>
            </div>

            <div className="md:hidden p-4 space-y-3">
              {!selectedStudent.paymentGroups?.length ? (
                <div className="py-5 text-center text-gray-400 text-xs">لا توجد دفعات سابقة مسجلة</div>
              ) : (
                selectedStudent.paymentGroups.map((group) => (
                  <div key={group.id} className="rounded-xl border border-gray-200 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-gray-700 text-sm">
                        {group.receivedOn}
                        {group.subject?.name ? ` · ${group.subject.name}` : ''}
                      </span>
                      <span className="font-bold text-emerald-600 font-mono whitespace-nowrap">
                        {formatEGP(group.totalAmount)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                      <span>{group.recordedBy?.name || group.user?.name || '-'}</span>
                      {group.isVoided ? (
                        <span className="px-2 py-0.5 rounded-full font-bold bg-gray-100 text-gray-500 line-through">ملغاة</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full font-bold bg-green-100 text-green-700">مؤكدة</span>
                      )}
                    </div>
                    {isAdmin && !group.isVoided && (
                      <button
                        type="button"
                        onClick={() => setVoidPaymentGroupId(group.id)}
                        className="w-full text-xs text-red-700 font-bold px-3 py-2 bg-red-50 rounded-lg"
                      >
                        إلغاء الدفعة
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4">تاريخ الاستلام</th>
                    <th className="py-3 px-4">المادة</th>
                    <th className="py-3 px-4">إجمالي الدفعة</th>
                    <th className="py-3 px-4">المسؤول عن التسجيل</th>
                    <th className="py-3 px-4">الحالة</th>
                    {isAdmin && <th className="py-3 px-4 text-center">إجراءات</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {!selectedStudent.paymentGroups ||
                  selectedStudent.paymentGroups.length === 0 ? (
                    <tr>
                      <td colSpan={isAdmin ? 6 : 5} className="py-6 text-center text-gray-400 text-xs">
                        لا توجد دفعات سابقة مسجلة
                      </td>
                    </tr>
                  ) : (
                    selectedStudent.paymentGroups.map((group) => (
                      <tr key={group.id} className="hover:bg-gray-50/50">
                        <td className="py-3 px-4 font-semibold text-gray-700">
                          {group.receivedOn}
                        </td>
                        <td className="py-3 px-4 text-xs font-bold text-gray-800">
                          {group.subject?.name || '-'}
                        </td>
                        <td className="py-3 px-4 font-bold text-emerald-600 font-mono">
                          {formatEGP(group.totalAmount)}
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-500">
                          {group.recordedBy?.name || group.user?.name || '-'}
                        </td>
                        <td className="py-3 px-4">
                          {group.isVoided ? (
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-500 line-through">
                              ملغاة
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700">
                              مؤكدة
                            </span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="py-3 px-4 text-center">
                            {!group.isVoided && (
                              <button
                                type="button"
                                onClick={() => setVoidPaymentGroupId(group.id)}
                                className="text-xs text-red-600 hover:text-red-800 font-bold px-2.5 py-1 bg-red-50 rounded-lg hover:bg-red-100 transition-colors cursor-pointer"
                              >
                                إلغاء الدفعة
                              </button>
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!paymentConfirmation}
        title={paymentConfirmation === 'subscription' ? 'تأكيد سداد الاشتراك الشهري' : 'تأكيد سداد الرسوم'}
        message={
          paymentConfirmation === 'subscription'
            ? `تأكيد سداد اشتراك (${subscriptionSubjects.find((subject) => subject.subjectId === subscriptionSubjectId)?.name || 'المادة'}) لشهر (${subMonth}) بمبلغ ${formatEGP(subFee?.subscriptionFee)} بتاريخ ${receivedOn}؟`
            : `تأكيد سداد ${selectedChargeIds.size} رسم/رسوم للطالب (${selectedStudent?.fullName || ''}) بإجمالي ${formatEGP(selectedTotal)} بتاريخ ${receivedOn}؟`
        }
        confirmText="تأكيد تسجيل الدفعة"
        cancelText="إلغاء"
        isLoading={isSubmitting}
        onConfirm={handleConfirmPayment}
        onCancel={() => setPaymentConfirmation(null)}
      />

      {/* Waive Charge(s) Modal (BR-22) */}
      <ConfirmModal
        isOpen={!!waiveTarget}
        title={waiveTarget?.scope === 'subject' ? 'إعفاء كل رسوم المادة غير المسددة' : 'إعفاء رسم غير مسدد'}
        message={
          waiveTarget
            ? waiveTarget.scope === 'subject'
              ? `هل أنت متأكد من إعفاء جميع الرسوم غير المسددة لمادة (${waiveTarget.subjectName}) بإجمالي ${formatEGP(waiveTarget.totalAmount)}؟ الإعفاء نهائي ولا يمكن التراجع عنه وسيُستبعد من الرصيد المستحق.`
              : `هل أنت متأكد من إعفاء الرسم المحدد لمادة (${waiveTarget.subjectName}) بقيمة ${formatEGP(waiveTarget.totalAmount)}؟ الإعفاء نهائي ولا يمكن التراجع عنه وسيُستبعد من الرصيد المستحق.`
            : ''
        }
        confirmText="تأكيد الإعفاء"
        isDanger={true}
        isLoading={isWaiving}
        onConfirm={handleWaiveCharges}
        onCancel={() => setWaiveTarget(null)}
      />

      {/* Void Payment Group Modal (FR-PAY-06) */}
      <ConfirmModal
        isOpen={!!voidPaymentGroupId}
        title="إلغاء دفعة مسددة"
        message="هل أنت متأكد من إلغاء هذه الدفعة ككل؟ ستتغير حالة الرسوم المرتبطة وفق شهر الاستحقاق."
        confirmText="تأكيد الإلغاء"
        isDanger={true}
        isLoading={isVoiding}
        onConfirm={handleVoidPaymentGroup}
        onCancel={() => setVoidPaymentGroupId(null)}
      />
    </div>
  );
}

export default function PaymentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center py-24">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <PaymentsContent />
    </Suspense>
  );
}

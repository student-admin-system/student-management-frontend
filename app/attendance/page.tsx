'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { Level, Student, Attendance, Subject } from '@/lib/types';
import { formatEGP } from '@/lib/format';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import {
  CalendarCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  Trash2,
  UserCheck,
  Calendar,
  Layers,
  BookOpen,
  CreditCard,
  UserX,
  Sparkles,
  Hash,
  Clock,
} from 'lucide-react';

export default function AttendancePage() {
  useProtected();

  const [date, setDate] = useState('');
  const [cairoToday, setCairoToday] = useState('');
  useEffect(() => {
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
    setCairoToday(todayStr);
    setDate(todayStr);
  }, []);

  const [subjectId, setSubjectId] = useState('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [levelId, setLevelId] = useState('');
  const [levels, setLevels] = useState<Level[]>([]);
  const [effectiveFee, setEffectiveFee] = useState<{
    subscriptionFee?: string | number;
    perLessonFee?: string | number;
  } | null>(null);
  const [isLoadingStructure, setIsLoadingStructure] = useState(true);

  // Dynamic lesson number
  const [lessonNumber, setLessonNumber] = useState<number | null>(null);

  // Student search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotal, setSearchTotal] = useState(0);
  const [searchTotalPages, setSearchTotalPages] = useState(1);
  const [submittingStudentId, setSubmittingStudentId] = useState<string | null>(null);

  // Lesson attendance & absent list
  const [recordedList, setRecordedList] = useState<Attendance[]>([]);
  const [absentList, setAbsentList] = useState<Array<{
    id: string;
    studentNumber: number;
    fullName: string;
    monthlyBillingState?: { method: 'SUBSCRIPTION' | 'PER_LESSON'; isConfirmed: boolean } | null;
    hasWaivedSubscriptionCharge?: boolean;
  }>>([]);
  const [recordedPage, setRecordedPage] = useState(1);
  const [absentPage, setAbsentPage] = useState(1);
  const [recordedTotal, setRecordedTotal] = useState(0);
  const [absentTotal, setAbsentTotal] = useState(0);
  const [recordedTotalPages, setRecordedTotalPages] = useState(1);
  const [absentTotalPages, setAbsentTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState<'recorded' | 'absent'>('recorded');
  const [isLoadingRecorded, setIsLoadingRecorded] = useState(false);

  // Operation feedback
  const [latestResult, setLatestResult] = useState<{
    success: boolean;
    studentName: string;
    billingInfo: string;
    paid: boolean;
    lessonNumber?: number;
    note?: string | null;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Void modal
  const [voidAttendanceTarget, setVoidAttendanceTarget] = useState<{
    id: string;
    hasPaidPerLesson: boolean;
    hasPerLessonCharge: boolean;
  } | null>(null);
  const [isVoiding, setIsVoiding] = useState(false);
  const recordInFlight = useRef(false);

  // Auto-dismiss attendance feedback banner after 5 seconds (5000ms)
  useEffect(() => {
    if (!latestResult) return;
    const timer = setTimeout(() => {
      setLatestResult(null);
    }, 5000);
    return () => clearTimeout(timer);
  }, [latestResult]);

  // Load subjects and shared levels (no auto-selection: both must be chosen explicitly).
  // A level is shared between subjects, so a level appears under each subject it offers.
  useEffect(() => {
    async function init() {
      try {
        setIsLoadingStructure(true);
        const [subjectList, levelList] = await Promise.all([
          api.get<Subject[]>('/subjects'),
          api.get<Level[]>('/subjects/levels'),
        ]);
        setSubjects((subjectList || []).filter((subject) => subject.isActive));
        setLevels(levelList || []);
      } catch {
        setError('مش قادرين نحمّل المواد والمستويات. جرّب تاني.');
      } finally {
        setIsLoadingStructure(false);
      }
    }
    init();
  }, []);

  const availableLevels = useMemo(
    () => levels.filter((level) => level.isActive),
    [levels]
  );
  const availableSubjects = useMemo(() => {
    const selectedLevel = levels.find((level) => level.id === levelId);
    if (!selectedLevel) return [];
    const offeredSubjectIds = new Set(
      (selectedLevel.subjects || [])
        .filter((subject) => subject.isOffered && subject.isActive)
        .map((subject) => subject.id)
    );
    return subjects.filter((subject) => offeredSubjectIds.has(subject.id));
  }, [levels, levelId, subjects]);

  const hasSelection = Boolean(subjectId && levelId);

  const handleSubjectChange = (value: string) => {
    setSubjectId(value);
    setSearchQuery('');
    setSearchResults([]);
    setEffectiveFee(null);
    setRecordedList([]);
    setAbsentList([]);
    setRecordedPage(1);
    setAbsentPage(1);
    setRecordedTotal(0);
    setAbsentTotal(0);
    setLessonNumber(null);
    setError(null);
  };

  const handleLevelChange = (value: string) => {
    setLevelId(value);
    setSubjectId('');
    setSearchQuery('');
    setSearchResults([]);
    setEffectiveFee(null);
    setRecordedList([]);
    setAbsentList([]);
    setRecordedPage(1);
    setAbsentPage(1);
    setRecordedTotal(0);
    setAbsentTotal(0);
    setLessonNumber(null);
    setError(null);
  };

  // Load effective fees for selected level and month
  useEffect(() => {
    if (!subjectId || !levelId || !date) return;
    async function loadFee() {
      try {
        const month = date.slice(0, 7);
        const fee = await api.get<any>(
          `/fees/effective?levelId=${levelId}&subjectId=${subjectId}&month=${month}`
        );
        setEffectiveFee(fee);
      } catch {
        setEffectiveFee(null);
      }
    }
    loadFee();
  }, [subjectId, levelId, date]);

  // Load lesson attendances & eligible roster for any selected non-future date.
  const fetchLessonAttendance = useCallback(async (pageOverrides?: {
    recordedPage?: number;
    absentPage?: number;
  }) => {
    if (!subjectId || !levelId || !date) return;
    try {
      setIsLoadingRecorded(true);
      const params = new URLSearchParams({
        levelId,
        subjectId,
        date,
        pageSize: '20',
        recordedPage: String(pageOverrides?.recordedPage ?? recordedPage),
        absentPage: String(pageOverrides?.absentPage ?? absentPage),
      });
      const res = await api.get<any>(
        `/attendance/lesson?${params.toString()}`
      );
      
      if (res && res.attendances) {
        setRecordedList(res.attendances || []);
        setAbsentList(res.informationalAbsentList || []);
        setRecordedTotal(
          res.recordedTotal ?? res.recordedPagination?.totalItems ?? res.attendances.length
        );
        setAbsentTotal(
          res.absentTotal ??
            res.absentPagination?.totalItems ??
            res.informationalAbsentList?.length ??
            0
        );
        setRecordedTotalPages(res.recordedPagination?.totalPages ?? 1);
        setAbsentTotalPages(res.absentPagination?.totalPages ?? 1);
        setLessonNumber(res.lessonNumber ?? null);
      } else if (Array.isArray(res)) {
        setRecordedList(res);
        setAbsentList([]);
        setRecordedTotal(res.length);
        setAbsentTotal(0);
        setRecordedTotalPages(1);
        setAbsentTotalPages(1);
      } else {
        setRecordedList([]);
        setAbsentList([]);
        setRecordedTotal(0);
        setAbsentTotal(0);
        setRecordedTotalPages(1);
        setAbsentTotalPages(1);
      }
    } catch {
      setRecordedList([]);
      setAbsentList([]);
      setRecordedTotal(0);
      setAbsentTotal(0);
      setRecordedTotalPages(1);
      setAbsentTotalPages(1);
    } finally {
      setIsLoadingRecorded(false);
    }
  }, [subjectId, levelId, date, cairoToday, recordedPage, absentPage]);

  useEffect(() => {
    fetchLessonAttendance();
  }, [fetchLessonAttendance]);

  // Search students for attendance (FR-STU-04)
  useEffect(() => {
    if (!searchQuery.trim() || !subjectId || !levelId) {
      setSearchResults([]);
      setSearchTotal(0);
      setSearchTotalPages(1);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const month = date.slice(0, 7);
        const res = await api.get<any>(
          `/students?q=${encodeURIComponent(
            searchQuery.trim()
          )}&forAttendance=true&levelId=${levelId}&subjectId=${subjectId}&month=${month}&page=${searchPage}&pageSize=20`
        );
        const list = res.data || (Array.isArray(res) ? res : []);
        setSearchResults(list);
        setSearchTotal(res.total ?? list.length);
        setSearchTotalPages(res.totalPages ?? 1);
      } catch {
        setSearchResults([]);
        setSearchTotal(0);
        setSearchTotalPages(1);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, searchPage, subjectId, levelId, date]);

  // Record attendance with specified billing action (SRS v2.0)
  const handleRecord = (
    studentId: string,
    studentName: string,
    billingAction: 'PAY_PER_LESSON' | 'ATTEND_UNPAID' | 'PAY_SUBSCRIPTION' | 'DEFER_SUBSCRIPTION' = 'PAY_PER_LESSON'
  ) => {
    if (!subjectId || !levelId || !date) {
      setError('اختار المادة والمستوى والتاريخ الأول.');
      return;
    }

    void executeRecordAttendance({
      studentId,
      studentName,
      billingAction,
    });
  };

  const executeRecordAttendance = async (pending: {
    studentId: string;
    studentName: string;
    billingAction: 'PAY_PER_LESSON' | 'ATTEND_UNPAID' | 'PAY_SUBSCRIPTION' | 'DEFER_SUBSCRIPTION';
  }) => {
    if (!pending || recordInFlight.current) return;
    const { studentId, studentName, billingAction } = pending;
    recordInFlight.current = true;
    try {
      setSubmittingStudentId(studentId);
      setError(null);
      setLatestResult(null);

      const res = await api.post<any>('/attendance', {
        studentId,
        levelId,
        subjectId,
        lessonDate: date,
        billingAction,
      });
      // Reconcile the currently visible pages locally; POST success is the
      // completion boundary, not the subsequent roster refresh.
      const absentStudent = absentList.find((student) => student.id === studentId);
      const attendance: Attendance = {
        ...(res.attendance || {}),
        id: res.attendance?.id || `pending-${studentId}`,
        studentId,
        lessonId: res.attendance?.lessonId || '',
        isVoided: false,
        lessonNumber: res.lessonNumber,
        student: absentStudent ? {
          id: absentStudent.id,
          studentNumber: absentStudent.studentNumber,
          fullName: absentStudent.fullName,
        } as Student : undefined,
      };
      setRecordedList((current) => [attendance, ...current.filter((item) => item.studentId !== studentId)].slice(0, 20));
      setAbsentList((current) => current.filter((student) => student.id !== studentId));
      setRecordedTotal((current) => current + 1);
      setAbsentTotal((current) => Math.max(0, current - 1));
      setRecordedTotalPages((current) => Math.max(current, Math.ceil((recordedTotal + 1) / 20)));
      setAbsentTotalPages((current) => Math.max(1, Math.ceil(Math.max(0, absentTotal - 1) / 20)));
      setLessonNumber(res.lessonNumber ?? lessonNumber);
      setRecordedPage(1);
      setAbsentPage(1);

      // Clear search query
      setSearchQuery('');
      setSearchResults([]);
      setSearchPage(1);

      // Extract clear feedback message based on billing result
      let billingInfo = 'اتسجل الحضور.';
      let isPaid = false;

      if (res.billingResult === 'CHARGE_CREATED_AND_PAID') {
        const amt = res.charge?.amount || effectiveFee?.perLessonFee || '';
        billingInfo = `اتسجل الحضور واتدفعت رسوم الحصة (${formatEGP(amt)}).`;
        isPaid = true;
      } else if (res.billingResult === 'SUBSCRIPTION_PAID') {
        const amt = res.charge?.amount || effectiveFee?.subscriptionFee || '';
        billingInfo = `اتفعّل الاشتراك الشهري واتدفع (${formatEGP(amt)}).`;
        isPaid = true;
      } else if (res.billingResult === 'SUBSCRIPTION_UNPAID') {
        const amt = res.charge?.amount || effectiveFee?.subscriptionFee || '';
        billingInfo = `اتسجل الحضور والاشتراك الشهري مستحق (${formatEGP(amt)}).`;
        isPaid = false;
      } else if (res.billingResult === 'CHARGE_CREATED') {
        const amt = res.charge?.amount || effectiveFee?.perLessonFee || '';
        billingInfo = `اتسجل الحضور ورسوم الحصة مستحقة (${formatEGP(amt)}).`;
        isPaid = false;
      } else if (res.billingResult === 'SUBSCRIPTION_COVERED') {
        billingInfo = 'الحضور مغطى بالاشتراك الشهري، من غير رسوم إضافية.';
        isPaid = true;
      }

      setLatestResult({
        success: true,
        studentName: res.studentName || studentName,
        billingInfo,
        paid: isPaid,
        lessonNumber: res.lessonNumber,
        note: res.note,
      });
      // Best-effort sync only after immediate feedback and local reconciliation.
      void fetchLessonAttendance({ recordedPage: 1, absentPage: 1 });
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'مش قادرين نسجّل الحضور. جرّب تاني.'));
    } finally {
      recordInFlight.current = false;
      setSubmittingStudentId(null);
    }
  };

  // Void attendance (PERM-08 with Cairo timezone check)
  const handleVoidAttendance = async () => {
    if (!voidAttendanceTarget) return;
    try {
      setIsVoiding(true);
      setError(null);
      await api.post(`/attendance/${voidAttendanceTarget.id}/void`);
      setRecordedPage(1);
      setAbsentPage(1);
      await fetchLessonAttendance({ recordedPage: 1, absentPage: 1 });
      setVoidAttendanceTarget(null);
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'مش قادرين نلغي الحضور. جرّب تاني.'));
    } finally {
      setIsVoiding(false);
    }
  };

  const selectedLevel = levels.find((l) => l.id === levelId);
  const selectedSubjectName =
    subjects.find((subject) => subject.id === subjectId)?.name || '';

  return (
    <div className="space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Title & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
              تسجيل الحضور
            </h1>
            {lessonNumber && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-black">
                <Hash className="w-3.5 h-3.5" />
                <span>حصة رقم {lessonNumber} لهذا الشهر</span>
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">
            اختار اليوم والمادة والمستوى، وبعدها دوّر على الطالب وسجّل حضوره.
          </p>
        </div>

        {effectiveFee && (
          <div className="inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-blue-200/80 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-900 self-start sm:self-auto">
            <span>
              سعر الحصة: <strong className="text-sm text-blue-700 font-extrabold">{formatEGP(effectiveFee.perLessonFee)}</strong>
            </span>
            <span className="text-blue-300">|</span>
            <span>
              الاشتراك الشهري: <strong className="text-sm text-blue-700 font-extrabold">{formatEGP(effectiveFee.subscriptionFee)}</strong>
            </span>
          </div>
        )}
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Lesson Selector Bar (SRS v2.0: Subject + Level + Date, No Groups) */}
      <div className="grid min-w-0 grid-cols-2 items-end gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 shadow-xs sm:gap-4 sm:p-5 xl:grid-cols-4">
        {/* Date */}
        <div className="col-span-2 min-w-0 sm:col-span-1">
          <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-blue-600" />
            <span>تاريخ الحصة</span>
          </label>
          <input
            type="date"
            value={date}
            max={cairoToday || undefined}
            onChange={(e) => {
              setDate(e.target.value);
              setRecordedPage(1);
              setAbsentPage(1);
            }}
            className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
          />
        </div>

        {/* Level */}
        <div className="min-w-0">
          <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-blue-600" />
            <span>المستوى الدراسي</span>
          </label>
          <select
            value={levelId}
            onChange={(e) => handleLevelChange(e.target.value)}
            disabled={isLoadingStructure}
            className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">اختار المستوى</option>
            {availableLevels.map((level) => (
              <option key={level.id} value={level.id}>{level.name}</option>
            ))}
          </select>
        </div>

        {/* Subject */}
        <div className="min-w-0">
          <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>المادة الدراسية</span>
          </label>
          <select
            value={subjectId}
            onChange={(e) => handleSubjectChange(e.target.value)}
            disabled={isLoadingStructure || !levelId || availableSubjects.length === 0}
            className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all disabled:cursor-not-allowed disabled:opacity-50"
          >
            <option value="">{levelId ? 'اختار المادة' : 'اختار المستوى الأول'}</option>
            {availableSubjects.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
        </div>

        {/* Lesson Summary Card */}
        <div className="col-span-2 flex min-w-0 items-center justify-between gap-2 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50/50 p-3 sm:col-span-1">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-blue-600">الحصة الحالية</div>
            <div className="text-sm font-black text-gray-900 mt-0.5 break-words">
              {selectedLevel ? `${selectedLevel.name} - ${selectedSubjectName}` : 'اختار المستوى والمادة'}
            </div>
          </div>
          <div className="text-left shrink-0">
            <span className="px-3 py-1 rounded-xl bg-white text-blue-700 font-black text-xs shadow-2xs border border-blue-200">
              {lessonNumber ? `حصة #${lessonNumber}` : 'حصة جديدة'}
            </span>
          </div>
        </div>
      </div>

      {/* Immediate Billing Result Banner */}
      {latestResult && (
        <div
          className={`rounded-2xl p-4 flex items-center justify-between animate-in fade-in zoom-in-95 duration-150 border ${
            latestResult.paid
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-blue-50 border-blue-200 text-blue-950'
          }`}
        >
          <div className="flex items-center gap-3">
            <CheckCircle2
              className={`w-6 h-6 shrink-0 ${
                latestResult.paid ? 'text-emerald-600' : 'text-blue-600'
              }`}
            />
            <div>
              <div className="font-bold text-base flex items-center gap-2">
                <span>{latestResult.studentName}</span>
                {latestResult.paid && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>اتدفع فورًا</span>
                  </span>
                )}
                {latestResult.lessonNumber && (
                  <span className="text-xs text-gray-500 font-bold">
                    (حصة رقم {latestResult.lessonNumber})
                  </span>
                )}
              </div>
              <div className="text-xs mt-0.5 font-medium opacity-90">
                {latestResult.billingInfo}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLatestResult(null)}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg bg-white/80 px-3 text-xs font-bold transition-colors hover:bg-white active:bg-gray-100"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Search and Streamlined Attendance Section */}
      <div className="bg-white rounded-2xl border border-gray-200/80 shadow-xs p-4 sm:rounded-3xl sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-blue-600" />
            <span>البحث وتسجيل حضور الطالب</span>
          </h2>
        </div>

        <div className="relative min-w-0">
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-gray-400">
            <Search className="w-5 h-5" />
          </div>
          <input
            type="text"
            disabled={!hasSelection}
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchPage(1);
            }}
            placeholder={!hasSelection ? 'اختار المادة والمستوى الأول' : 'دوّر باسم الطالب أو رقمه...'}
            className={`w-full max-w-full pr-12 pl-4 py-3.5 bg-gray-50 border border-gray-200 rounded-2xl text-base font-medium focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all shadow-inner ${!hasSelection ? 'opacity-50 cursor-not-allowed' : ''}`}
          />
        </div>

        {/* Search Results Dropdown/List with Streamlined v2.0 Billing Badges & Actions */}
        {isSearching && (
          <div className="space-y-3 rounded-xl border border-gray-100 p-4" role="status" aria-label="بندور على الطالب...">
            <span className="sr-only">بندور على الطالب...</span>
            <SkeletonBlock className="h-4 w-2/3" />
            <SkeletonBlock className="h-12 w-full" />
            <SkeletonBlock className="h-12 w-full" />
          </div>
        )}

        {searchQuery.trim() && !isSearching && searchResults.length === 0 && (
          <div className="py-6 text-center text-sm text-gray-500 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
            مفيش طالب نشط مطابق للاسم أو الرقم ده.
          </div>
        )}

        {searchResults.length > 0 && (
          <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-xl">
            <div className="divide-y divide-gray-100">
            {searchResults.map((stu) => {
              const alreadyRecorded = recordedList.some(
                (r) => r.studentId === stu.id && !r.isVoided
              );

              const billingState = stu.monthlyBillingState;
              const isConfirmed = !!billingState?.isConfirmed;
              const method = billingState?.method || (billingState as any)?.billingMethod;
              const isSub = isConfirmed && method === 'SUBSCRIPTION';
              const isPerLesson = isConfirmed && method === 'PER_LESSON';
              const isUnconfirmed = !isConfirmed;
              const isSubscriptionWaived = !!stu.hasWaivedSubscriptionCharge;

              const isSubmitting = submittingStudentId === stu.id;

              return (
                <div
                  key={stu.id}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-blue-50/30 transition-colors min-w-0"
                >
                  {/* Student Details */}
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="font-bold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-xl text-xs font-mono shrink-0">
                      #{stu.studentNumber}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-900 text-base break-words">{stu.fullName}</span>
                        {/* Billing status badge */}
                        {isSub && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200">
                            {isSubscriptionWaived ? 'اشتراك الشهر معفى' : 'اشتراك شهري'}
                          </span>
                        )}
                        {isPerLesson && (
                          <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 text-xs font-bold border border-purple-200">
                            نظام بالحصة
                          </span>
                        )}
                        {isUnconfirmed && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200">
                            أول حضور الشهر ده
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 font-medium mt-1 flex flex-wrap items-center gap-3">
                        {stu.outstandingBalance !== undefined && Number(stu.outstandingBalance) > 0 && (
                          <span className="text-rose-600 font-bold">
                            عليه: {formatEGP(stu.outstandingBalance)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions according to SRS v2.0 Workflow */}
                  <div className="shrink-0 max-w-full min-w-0">
                    {alreadyRecorded ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-800 text-xs font-bold">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>مسجل بالفعل بالدرس</span>
                      </span>
                    ) : isSub ? (
                      /* Confirmed Subscription: 1-Tap Attendance with NO payment options */
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleRecord(stu.id, stu.fullName, 'PAY_PER_LESSON')}
                        className="inline-flex min-h-11 items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl font-bold text-sm bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>{isSubmitting ? 'بنسجّل...' : 'سجّل الحضور'}</span>
                      </button>
                    ) : isPerLesson ? (
                      /* Confirmed Per-Lesson: Pay Now (Default) or Attend Unpaid */
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleRecord(stu.id, stu.fullName, 'PAY_PER_LESSON')}
                          className="inline-flex min-h-16 min-w-0 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-2 py-2 text-center text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span className="break-words">دفع الحصة الآن ({formatEGP(effectiveFee?.perLessonFee)})</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleRecord(stu.id, stu.fullName, 'ATTEND_UNPAID')}
                          className="inline-flex min-h-16 min-w-0 w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-100 px-2 py-2 text-center text-xs font-bold text-gray-700 transition-all hover:bg-gray-200 cursor-pointer disabled:opacity-50"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span className="break-words">حضور بدون دفع / آجل</span>
                        </button>
                      </div>
                    ) : (
                      /* Unconfirmed (First attendance in month): 3 Options */
                      <div className="grid grid-cols-2 gap-2">
                        {/* Option 1: Pay Per-Lesson Now (Default) */}
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleRecord(stu.id, stu.fullName, 'PAY_PER_LESSON')}
                          className="inline-flex min-h-16 min-w-0 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-2 py-2 text-center text-xs font-bold text-white shadow-xs transition-all hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                          title="تثبيت نظام الحصة وسداد الحصة فورياً"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span className="break-words">دفع الحصة الآن ({formatEGP(effectiveFee?.perLessonFee)})</span>
                        </button>

                        {/* Option 2: Attend Unpaid */}
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => handleRecord(stu.id, stu.fullName, 'ATTEND_UNPAID')}
                          className="inline-flex min-h-16 min-w-0 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-2 py-2 text-center text-xs font-bold text-amber-800 transition-all hover:bg-amber-100 cursor-pointer disabled:opacity-50"
                          title="تثبيت نظام الحصة مع تسجيل رسم آجل"
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span className="break-words">حضور بدون دفع / آجل</span>
                        </button>

                        {isSubscriptionWaived ? (
                          <div className="col-span-2 w-full rounded-xl border border-purple-200 bg-purple-50 p-3 text-xs font-semibold text-purple-900">
                            اشتراك هذا الشهر معفى، ولا يمكن تسجيل سداد أو مطالبة جديدة له.
                          </div>
                        ) : (
                          <>
                            {/* Option 3: Pay Subscription Now */}
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => handleRecord(stu.id, stu.fullName, 'PAY_SUBSCRIPTION')}
                              className="inline-flex min-h-16 min-w-0 w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-2 py-2 text-center text-xs font-bold text-white shadow-xs transition-all hover:bg-indigo-700 cursor-pointer disabled:opacity-50"
                              title="تثبيت نظام الاشتراك الشهري وسداد الاشتراك بالكامل الآن"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span className="break-words">دفع اشتراك الشهر ({formatEGP(effectiveFee?.subscriptionFee)})</span>
                            </button>

                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => handleRecord(stu.id, stu.fullName, 'DEFER_SUBSCRIPTION')}
                              className="inline-flex min-h-16 min-w-0 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-100 px-2 py-2 text-center text-xs font-bold text-amber-900 transition-all hover:bg-amber-200 cursor-pointer disabled:opacity-50"
                              title="تثبيت الاشتراك الشهري وتسجيله مستحقاً دون تحصيل الآن"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span className="break-words">اشتراك شهري آجل ({formatEGP(effectiveFee?.subscriptionFee)})</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            </div>
            {searchTotalPages > 1 && (
              <div className="flex items-center justify-between gap-2 border-t border-gray-100 bg-gray-50 px-3 py-2">
                <span className="text-xs text-gray-500">
                  {searchTotal} طالب · صفحة {searchPage} من {searchTotalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={searchPage <= 1 || isSearching}
                    onClick={() => setSearchPage((current) => Math.max(1, current - 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    السابق
                  </button>
                  <button
                    type="button"
                    disabled={searchPage >= searchTotalPages || isSearching}
                    onClick={() => setSearchPage((current) => Math.min(searchTotalPages, current + 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    التالي
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Tabs: Recorded Students vs Absent List */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('recorded')}
              className={`min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'recorded'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <CalendarCheck className="w-4 h-4" />
              <span>اتسجل حضورهم ({recordedTotal})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('absent')}
              className={`min-h-11 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'absent'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <UserX className="w-4 h-4" />
              <span>لسه ما اتسجلش ({absentTotal})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => fetchLessonAttendance()}
            className="min-h-11 rounded-lg px-3 text-xs text-blue-700 hover:bg-blue-50 active:bg-blue-100 font-bold self-end sm:self-auto cursor-pointer"
          >
            تحديث القائمة
          </button>
        </div>

        {activeTab === 'recorded' ? (
          <>
            <div className="hidden max-w-full overflow-x-auto md:block">
              <table className="w-full min-w-[560px] text-right text-sm">
              <thead className="bg-gray-50/70 text-gray-600 text-xs font-bold border-b border-gray-200">
                <tr>
                  <th className="py-3 px-4">رقم الطالب</th>
                  <th className="py-3 px-4">اسم الطالب</th>
                  <th className="py-3 px-4">المسؤول عن التسجيل</th>
                  <th className="py-3 px-4">حالة الحضور</th>
                  <th className="py-3 px-4 text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoadingRecorded ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="space-y-3 p-4" role="status" aria-label="بنحمّل الحضور...">
                        <span className="sr-only">بنحمّل الحضور...</span>
                        <SkeletonBlock className="h-10 w-full" />
                        <SkeletonBlock className="h-10 w-full" />
                        <SkeletonBlock className="h-10 w-full" />
                      </div>
                    </td>
                  </tr>
                ) : recordedList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">
                      لسه مفيش حضور متسجل للحصة دي.
                    </td>
                  </tr>
                ) : (
                  recordedList.map((att) => (
                    <tr
                      key={att.id}
                      className={att.isVoided ? 'bg-gray-50/50 opacity-60' : 'hover:bg-gray-50/40'}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-600">
                        #{att.student?.studentNumber}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-900">
                        {att.student?.id ? (
                          <Link href={`/students/${att.student.id}`} className="hover:text-blue-700 hover:underline">
                            {att.student.fullName}
                          </Link>
                        ) : (
                          att.student?.fullName
                        )}
                        {att.student?.deletedAt && (
                          <span className="block mt-1 w-fit px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                            محذوف من السجل النشط
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500">
                        {att.recordedBy?.name || att.user?.name || '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        {att.isVoided ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-gray-100 text-gray-500 line-through">
                            ملغي
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                            حاضر
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {!att.isVoided && (
                          <button
                            type="button"
                            onClick={() => {
                              const perLessonCharge = att.charges?.find((charge) => charge.type === 'PER_LESSON');
                              setVoidAttendanceTarget({
                                id: att.id,
                                hasPaidPerLesson: perLessonCharge?.status === 'PAID' || !!perLessonCharge?.payments?.length,
                                hasPerLessonCharge: !!perLessonCharge,
                              });
                            }}
                            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-rose-50 px-3 text-rose-700 hover:bg-rose-100 active:bg-rose-200 text-xs font-bold transition-colors cursor-pointer"
                            title="إلغاء الحضور (نفس اليوم للقائم بالتسجيل، أو في أي وقت للمدير)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>إلغاء</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              </table>
            </div>

            <div className="md:hidden p-3 space-y-2">
              {isLoadingRecorded ? (
                <div className="space-y-2" role="status" aria-label="بنحمّل الحضور...">
                  {Array.from({ length: 4 }, (_, index) => <SkeletonBlock key={index} className="h-20 w-full" />)}
                </div>
              ) : recordedList.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  لسه مفيش حضور متسجل للحصة دي.
                </p>
              ) : (
                recordedList.map((att) => (
                  <div
                    key={att.id}
                    className={`min-w-0 rounded-xl border p-3 ${
                      att.isVoided
                        ? 'border-gray-200 bg-gray-50 opacity-70'
                        : 'border-gray-200/70 bg-white'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-2">
                      <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-1 font-mono text-xs font-bold text-gray-600">
                        #{att.student?.studentNumber ?? '-'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-bold text-gray-900">
                          {att.student?.id ? (
                            <Link href={`/students/${att.student.id}`} className="hover:text-blue-700 hover:underline">
                              {att.student.fullName}
                            </Link>
                          ) : (
                            att.student?.fullName || 'اسم غير متاح'
                          )}
                        </p>
                        {att.student?.deletedAt && (
                          <span className="mt-1 block w-fit rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
                            محذوف من السجل النشط
                          </span>
                        )}
                        {att.isVoided && (
                          <span className="mt-1 block w-fit rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-bold text-gray-600">
                            ملغي
                          </span>
                        )}
                      </div>
                    </div>
                    {!att.isVoided && (
                      <button
                        type="button"
                        onClick={() => {
                          const perLessonCharge = att.charges?.find((charge) => charge.type === 'PER_LESSON');
                          setVoidAttendanceTarget({
                            id: att.id,
                            hasPaidPerLesson: perLessonCharge?.status === 'PAID' || !!perLessonCharge?.payments?.length,
                            hasPerLessonCharge: !!perLessonCharge,
                          });
                        }}
                        className="mt-3 min-h-11 w-full rounded-lg bg-rose-50 px-3 text-xs font-bold text-rose-700"
                        title="إلغاء الحضور (نفس اليوم للقائم بالتسجيل، أو في أي وقت للمدير)"
                      >
                        إلغاء
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
            {recordedTotal > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3">
                <span className="text-xs text-gray-500">
                  عرض {(recordedPage - 1) * 20 + 1} إلى {Math.min(recordedPage * 20, recordedTotal)} من {recordedTotal}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={recordedPage <= 1 || isLoadingRecorded}
                    onClick={() => setRecordedPage((current) => Math.max(1, current - 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    السابق
                  </button>
                  <span className="self-center text-xs font-bold">{recordedPage} / {recordedTotalPages}</span>
                  <button
                    type="button"
                    disabled={recordedPage >= recordedTotalPages || isLoadingRecorded}
                    onClick={() => setRecordedPage((current) => Math.min(recordedTotalPages, current + 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    التالي
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Absent List Tab */
          <div className="p-3 sm:p-5 space-y-3">
            {isLoadingRecorded ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3" role="status" aria-label="بنحمّل قائمة الطلاب...">
                {Array.from({ length: 6 }, (_, index) => <SkeletonBlock key={index} className="h-28 w-full" />)}
              </div>
            ) : absentList.length === 0 ? (
              <div className="py-8 text-center text-sm text-gray-500">
                كل الطلاب اتسجل حضورهم في الحصة دي.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {absentList.map((stu) => (
                  <div
                    key={stu.id}
                    className="min-w-0 p-3 bg-gray-50 border border-gray-200/70 rounded-xl space-y-2"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <span className="shrink-0 font-mono text-xs font-bold text-gray-500">
                        #{stu.studentNumber}
                      </span>
                      <span className="min-w-0 break-words text-xs font-bold text-gray-800">
                        <Link href={`/students/${stu.id}`} className="hover:text-blue-700 hover:underline">
                          {stu.fullName}
                        </Link>
                      </span>
                    </div>
                    {stu.monthlyBillingState?.isConfirmed && stu.monthlyBillingState.method === 'SUBSCRIPTION' ? (
                      <button type="button" disabled={submittingStudentId === stu.id}
                        onClick={() => handleRecord(stu.id, stu.fullName, 'PAY_PER_LESSON')}
                        className="min-h-11 w-full rounded-lg bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 active:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
                        تسجيل الحضور (اشتراك شهري)
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button type="button" disabled={submittingStudentId === stu.id}
                          onClick={() => handleRecord(stu.id, stu.fullName, 'PAY_PER_LESSON')}
                          className="min-h-12 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700 active:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
                          دفع الحصة الآن ({formatEGP(effectiveFee?.perLessonFee)})
                        </button>
                        <button type="button" disabled={submittingStudentId === stu.id}
                          onClick={() => handleRecord(stu.id, stu.fullName, 'ATTEND_UNPAID')}
                          className="min-h-12 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100 active:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50">
                          حضور آجل
                        </button>
                        {!stu.monthlyBillingState?.isConfirmed && (stu.hasWaivedSubscriptionCharge ? (
                          <div className="col-span-2 rounded-lg bg-purple-50 p-2 text-center text-[11px] font-semibold text-purple-900">
                            اشتراك الشهر معفى ولا يمكن إنشاء مطالبة جديدة
                          </div>
                        ) : (
                          <>
                            <button type="button" disabled={submittingStudentId === stu.id}
                              onClick={() => handleRecord(stu.id, stu.fullName, 'PAY_SUBSCRIPTION')}
                              className="min-h-12 rounded-lg bg-indigo-600 px-2 py-1 text-xs font-bold text-white hover:bg-indigo-700 active:bg-indigo-800 disabled:cursor-not-allowed disabled:opacity-50">
                              دفع الاشتراك الشهري ({formatEGP(effectiveFee?.subscriptionFee)})
                            </button>
                            <button type="button" disabled={submittingStudentId === stu.id}
                              onClick={() => handleRecord(stu.id, stu.fullName, 'DEFER_SUBSCRIPTION')}
                              className="min-h-12 rounded-lg border border-amber-200 bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900 hover:bg-amber-200 active:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-50">
                              اشتراك شهري آجل ({formatEGP(effectiveFee?.subscriptionFee)})
                            </button>
                          </>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {absentTotal > 0 && (
              <div className="flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                <span className="text-xs text-gray-500">
                  عرض {(absentPage - 1) * 20 + 1} إلى {Math.min(absentPage * 20, absentTotal)} من {absentTotal}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={absentPage <= 1 || isLoadingRecorded}
                    onClick={() => setAbsentPage((current) => Math.max(1, current - 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    السابق
                  </button>
                  <span className="self-center text-xs font-bold">{absentPage} / {absentTotalPages}</span>
                  <button
                    type="button"
                    disabled={absentPage >= absentTotalPages || isLoadingRecorded}
                    onClick={() => setAbsentPage((current) => Math.min(absentTotalPages, current + 1))}
                    className="min-h-11 min-w-11 rounded-lg border border-gray-200 bg-white px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    التالي
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Void Attendance Modal */}
      <ConfirmModal
        isOpen={!!voidAttendanceTarget}
        title="إلغاء الحضور؟"
        message={
          voidAttendanceTarget?.hasPaidPerLesson
            ? 'الحصة دي مدفوعة. لو ألغيت الحضور، هيتلغى رسم الحصة والدفعات المرتبطة بيه مع بعض، ومش هيفضل دين عليها.'
            : voidAttendanceTarget?.hasPerLessonCharge
              ? 'لو ألغيت الحضور، هيتلغى رسم الحصة غير المسدد المرتبط بيه، ومش هيفضل دين عليها.'
              : 'لو ألغيت الحضور، رسوم الاشتراك الشهري هتفضل زي ما هي. المساعد يقدر يلغي الحضور اللي سجّله بنفسه في نفس اليوم بتوقيت القاهرة.'
        }
        confirmText="أيوه، ألغِ الحضور"
        cancelText="تراجع"
        isDanger={true}
        isLoading={isVoiding}
        onConfirm={handleVoidAttendance}
        onCancel={() => setVoidAttendanceTarget(null)}
      />
    </div>
  );
}

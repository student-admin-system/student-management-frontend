'use client';

import React, { useState, useEffect, useCallback, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import {
  BillingMethod,
  DailyAttendancePaymentMethodFilter,
  DailyAttendanceReport,
  DailyAttendanceReportRow,
  DailyAttendanceStatusFilter,
  Level,
  PaginatedResult,
  Student,
  StudentAttendanceReport,
  StudentAttendanceReportItem,
  Subject,
} from '@/lib/types';
import { downloadCSV } from '@/lib/csv';
import { Alert } from '@/components/Alert';
import {
  CalendarCheck,
  Calendar,
  Layers,
  BookOpen,
  Download,
  Users,
  CheckCircle,
  HelpCircle,
  Search,
  XCircle,
  User,
  CreditCard,
  Filter,
  RotateCcw,
} from 'lucide-react';

function getCurrentCairoDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getCurrentCairoMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date());
}

function getPaymentMethodLabel(method: BillingMethod | null | undefined) {
  if (method === 'SUBSCRIPTION') return 'شهري';
  if (method === 'PER_LESSON') return 'حصة';
  return 'غير محدد';
}

function getAttendanceStatusLabel(status: DailyAttendanceReportRow['status']) {
  return status === 'PRESENT' ? 'حاضر' : 'غائب';
}

function AttendanceReportContent() {
  useProtected();
  const searchParams = useSearchParams();
  const initialStudentId = searchParams.get('studentId');

  // Report view modes: 'lesson' (Daily Lesson Attendance) vs 'student' (Student Cumulative Attendance Report)
  const [viewMode, setViewMode] = useState<'lesson' | 'student'>(initialStudentId ? 'student' : 'lesson');

  // Lesson view filters & pagination
  const [date, setDate] = useState(getCurrentCairoDate);
  const [subjectId, setSubjectId] = useState('');
  const [levelId, setLevelId] = useState('');
  const [levels, setLevels] = useState<Level[]>([]);
  const [statusFilter, setStatusFilter] = useState<DailyAttendanceStatusFilter>('ALL');
  const [paymentMethodFilter, setPaymentMethodFilter] =
    useState<DailyAttendancePaymentMethodFilter>('ALL');
  const [lessonPage, setLessonPage] = useState(1);
  const [lessonPageSize, setLessonPageSize] = useState(20);
  const [lessonReportData, setLessonReportData] = useState<DailyAttendanceReport | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Student view search & report
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [studentSearchResults, setStudentSearchResults] = useState<Student[]>([]);
  const [isSearchingStudent, setIsSearchingStudent] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentReport, setStudentReport] = useState<StudentAttendanceReport | null>(null);
  const [studentReportMonth, setStudentReportMonth] = useState(() => getCurrentCairoMonth());
  const [studentReportSubjectId, setStudentReportSubjectId] = useState('');
  const [studentReportPage, setStudentReportPage] = useState(1);
  const [studentReportPageSize, setStudentReportPageSize] = useState(20);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load levels and derive subjects
  useEffect(() => {
    async function loadLevels() {
      try {
        const data = await api.get<Level[]>('/subjects/levels');
        const levelList = data || [];
        setLevels(levelList);
        const firstLevel =
          levelList.find((lvl) =>
            (lvl.subjects || []).some((subject) => subject.isOffered && subject.isActive)
          ) ?? levelList[0];
        const firstOffer = (firstLevel?.subjects || []).find(
          (subject) => subject.isOffered && subject.isActive
        );
        setSubjectId(firstOffer?.id || firstLevel?.subjectId || '');
        setLevelId(firstLevel?.id || '');
      } catch (err) {
        setError(getArabicErrorMessage(err, 'تعذر تحميل بيانات المستويات'));
      }
    }
    loadLevels();
  }, []);

  const subjects = useMemo(() => {
    const map = new Map<string, Subject>();
    for (const lvl of levels) {
      const offers = (lvl.subjects || []).filter(
        (subject) => subject.isOffered && subject.isActive
      );
      if (offers.length > 0) {
        for (const offer of offers) {
          if (!map.has(offer.id)) {
            map.set(offer.id, {
              id: offer.id,
              name: offer.name,
              isActive: offer.isActive,
            } as Subject);
          }
        }
      } else if (lvl.subject && !map.has(lvl.subject.id)) {
        map.set(lvl.subject.id, lvl.subject);
      }
    }
    return Array.from(map.values());
  }, [levels]);

  const levelOffersSubject = useCallback(
    (level: Level, sid: string) =>
      (level.subjects || []).some(
        (subject) => subject.id === sid && subject.isOffered && subject.isActive
      ) || level.subjectId === sid,
    []
  );

  const availableLevels = useMemo(
    () => (subjectId ? levels.filter((lvl) => levelOffersSubject(lvl, subjectId)) : levels),
    [levels, subjectId, levelOffersSubject]
  );

  // Fetch daily lesson report with backend filters & pagination
  useEffect(() => {
    if (!levelId || !date || viewMode !== 'lesson') return;
    let cancelled = false;

    Promise.resolve().then(async () => {
      if (cancelled) return;
      try {
        setIsLoading(true);
        setError(null);
        const params = new URLSearchParams({
          levelId,
          date,
          status: statusFilter,
          paymentMethod: paymentMethodFilter,
          page: lessonPage.toString(),
          pageSize: lessonPageSize.toString(),
        });
        if (subjectId) {
          params.set('subjectId', subjectId);
        }
        const res = await api.get<DailyAttendanceReport>(
          `/reports/attendance?${params.toString()}`
        );
        if (!cancelled) {
          setLessonReportData(res);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getArabicErrorMessage(err, 'تعذر تحميل تقرير الحضور'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    levelId,
    subjectId,
    date,
    viewMode,
    statusFilter,
    paymentMethodFilter,
    lessonPage,
    lessonPageSize,
  ]);

  // Load student report
  const fetchStudentReport = useCallback(async (
    stuId: string,
    options: { month: string; page: number; pageSize: number; subjectId?: string }
  ) => {
    try {
      setIsLoading(true);
      setError(null);
      const params = new URLSearchParams({
        month: options.month,
        page: options.page.toString(),
        pageSize: options.pageSize.toString(),
      });
      if (options.subjectId) params.set('subjectId', options.subjectId);
      const rep = await api.get<StudentAttendanceReport>(
        `/reports/attendance/student/${stuId}?${params.toString()}`
      );
      setStudentReport(rep);
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل تقرير حضور الطالب'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Check URL studentId
  useEffect(() => {
    if (!initialStudentId) return;
    let cancelled = false;

    Promise.resolve().then(() => {
      if (cancelled) return;
      api.get<Student>(`/students/${initialStudentId}`).then((stu) => {
        if (!cancelled) setSelectedStudent(stu);
      }).catch(() => {});
      void fetchStudentReport(initialStudentId, {
        month: getCurrentCairoMonth(),
        page: 1,
        pageSize: 20,
        subjectId: '',
      });
    });

    return () => {
      cancelled = true;
    };
  }, [initialStudentId, fetchStudentReport]);

  // Search students for student report view
  useEffect(() => {
    if (!studentSearchQuery.trim()) {
      return;
    }
    const timer = setTimeout(async () => {
      try {
        setIsSearchingStudent(true);
        const res = await api.get<PaginatedResult<Student> | Student[]>(
          `/students?q=${encodeURIComponent(studentSearchQuery.trim())}&limit=8`
        );
        const list = Array.isArray(res) ? res : (res.data || []);
        setStudentSearchResults(list);
      } catch {
        setStudentSearchResults([]);
      } finally {
        setIsSearchingStudent(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [studentSearchQuery]);

  const handleSelectStudent = (stu: Student) => {
    setSelectedStudent(stu);
    setStudentSearchQuery('');
    setStudentSearchResults([]);
    setStudentReportPage(1);
    setStudentReportSubjectId('');
    fetchStudentReport(stu.id, {
      month: studentReportMonth,
      page: 1,
      pageSize: studentReportPageSize,
      subjectId: '',
    });
  };

  // Export CSV
  const handleExportCSV = async () => {
    if (viewMode === 'lesson') {
      if (!lessonReportData || !levelId || !date) return;
      try {
        setIsExporting(true);
        const headers = [
          'رقم الطالب',
          'اسم الطالب',
          'حالة الحضور',
          'طريقة الدفع',
          'المسؤول عن التسجيل',
        ];

        let allRows: DailyAttendanceReportRow[] = lessonReportData.rows || [];
        const totalItems = lessonReportData.total ?? allRows.length;
        if (totalItems > allRows.length) {
          const collected: DailyAttendanceReportRow[] = [];
          const exportPageSize = 100;
          const exportPages = Math.ceil(totalItems / exportPageSize);
          for (let p = 1; p <= exportPages; p++) {
            const params = new URLSearchParams({
              levelId,
              date,
              status: statusFilter,
              paymentMethod: paymentMethodFilter,
              page: p.toString(),
              pageSize: exportPageSize.toString(),
            });
            if (subjectId) {
              params.set('subjectId', subjectId);
            }
            const res = await api.get<DailyAttendanceReport>(
              `/reports/attendance?${params.toString()}`
            );
            collected.push(...(res.rows || []));
          }
          allRows = collected;
        }

        const rows = allRows.map((row) => [
          row.studentNumber,
          row.fullName,
          getAttendanceStatusLabel(row.status),
          getPaymentMethodLabel(row.paymentMethod),
          row.recordedBy?.name || '-',
        ]);
        downloadCSV(`تقرير_حضور_درس_${date}`, headers, rows);
      } catch (err) {
        setError(getArabicErrorMessage(err, 'تعذر تصدير ملف CSV'));
      } finally {
        setIsExporting(false);
      }
    } else {
      if (!studentReport) return;
      try {
        setIsExporting(true);
      const headers = [
        'تاريخ الحصة',
        'رقم الحصة بالشهر',
        'المسؤول',
        'حالة الحضور',
      ];
      let exportRecords = monthlyStudentAttendanceRecords;
      if (studentReportTotal > exportRecords.length && selectedStudent) {
        const exportPageSize = 100;
        const exportParams = new URLSearchParams({
          month: studentReportMonth,
          page: '1',
          pageSize: String(exportPageSize),
        });
        if (studentReportSubjectId) exportParams.set('subjectId', studentReportSubjectId);
        const firstPage = await api.get<StudentAttendanceReport>(
          `/reports/attendance/student/${selectedStudent.id}?${exportParams.toString()}`
        );
        exportRecords = [...(firstPage.records || firstPage.lessons || [])];
        const pages = Math.ceil((firstPage.total || 0) / exportPageSize);
        for (let page = 2; page <= pages; page++) {
          exportParams.set('page', String(page));
          const result = await api.get<StudentAttendanceReport>(
            `/reports/attendance/student/${selectedStudent.id}?${exportParams.toString()}`
          );
          exportRecords.push(...(result.records || result.lessons || []));
        }
      }
      const rows = exportRecords.map((r) => [
        r.date,
        `حصة #${r.lessonNumber ?? r.monthlyLessonNumber ?? '-'}`,
        r.recordedBy?.name ?? r.recordedByName ?? '-',
        r.status === 'PRESENT' ? 'حاضر' : 'غائب',
      ]);
      downloadCSV(
        `تقرير_حضور_الطالب_${studentReport.student.fullName}_${studentReportMonth}`,
        headers,
        rows
      );
      } catch (err) {
        setError(getArabicErrorMessage(err, 'تعذر تصدير ملف CSV'));
      } finally {
        setIsExporting(false);
      }
    }
  };

  const lessonSummary = lessonReportData?.summary ?? {
    totalStudents: 0,
    presentCount: 0,
    absentCount: 0,
    subscriptionCount: 0,
    perLessonCount: 0,
    unconfirmedCount: 0,
    filteredTotal: 0,
  };
  const lessonRows = lessonReportData?.rows ?? lessonReportData?.data ?? [];
  const lessonTotal = lessonReportData?.total ?? lessonRows.length;
  const lessonTotalPages = lessonReportData?.totalPages ?? 1;
  const hasActiveLessonFilters =
    statusFilter !== 'ALL' || paymentMethodFilter !== 'ALL';
  const studentAttendanceRecords: StudentAttendanceReportItem[] =
    studentReport?.records ?? studentReport?.lessons ?? [];
  const monthlyStudentAttendanceRecords = studentAttendanceRecords;
  const monthlyStudentAttendanceSummary = studentReport?.summary ?? {
    totalHeld: 0,
    totalAttended: 0,
    totalAbsent: 0,
  };
  const reportSubjectOptions = Array.from(
    new Map(
      [
        ...(studentReport?.subjects || []),
        ...(selectedStudent?.subjects || []).map((subject) => ({
          subjectId: subject.subjectId,
          subjectName: subject.subjectName,
          subjectStudentNumber: subject.subjectStudentNumber,
        })),
      ].map((subject) => [subject.subjectId, subject])
    ).values()
  );
  const studentReportTotal = studentReport?.total ?? monthlyStudentAttendanceRecords.length;
  const studentReportTotalPages =
    studentReport?.totalPages ?? studentReport?.pagination?.totalPages ?? 1;

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden animate-in fade-in duration-200">
      {/* Title & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-gray-900">تقرير الحضور والغياب</h1>
          <p className="text-sm text-gray-500 mt-1">
            كشف حضور الدرس اليومي حسب المادة والمستوى وطريقة الدفع، أو تقرير الحضور الشامل لطالب محدد
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            disabled={
              isExporting ||
              (viewMode === 'lesson'
                ? !lessonReportData || lessonTotal === 0
                : !studentReport || monthlyStudentAttendanceRecords.length === 0)
            }
            onClick={handleExportCSV}
            className="inline-flex min-h-11 items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl shadow-md shadow-emerald-500/20 text-xs transition-all disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'جاري التصدير...' : 'تصدير CSV'}</span>
          </button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* View Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-2">
        <button
          type="button"
          onClick={() => setViewMode('lesson')}
          className={`min-h-11 px-4 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer flex items-center gap-2 ${
            viewMode === 'lesson'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>كشف حضور درس محدد</span>
        </button>

        <button
          type="button"
          onClick={() => setViewMode('student')}
          className={`min-h-11 px-4 py-2.5 rounded-xl font-bold text-sm transition-all cursor-pointer flex items-center gap-2 ${
            viewMode === 'student'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <User className="w-4 h-4" />
          <span>تقرير حضور وغياب طالب (شامل)</span>
        </button>
      </div>

      {viewMode === 'lesson' ? (
        /* Lesson Attendance View */
        <div className="min-w-0 space-y-6">
          {/* Date, Subject/Level, Status & Payment Method Filters */}
          <div className="min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
            <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 items-end">
              <div className="min-w-0">
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>تاريخ الدرس:</span>
                </label>
                <input
                  type="date"
                  value={date}
                  lang="ar"
                  dir="ltr"
                  onChange={(e) => {
                    setDate(e.target.value);
                    setLessonPage(1);
                  }}
                  className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-600" />
                  <span>المادة:</span>
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => {
                    const nextSubjectId = e.target.value;
                    setSubjectId(nextSubjectId);
                    const matchingLevels = nextSubjectId
                      ? levels.filter((lvl) => levelOffersSubject(lvl, nextSubjectId))
                      : levels;
                    setLevelId(matchingLevels[0]?.id ?? '');
                    setLessonPage(1);
                  }}
                  className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                >
                  {subjects.length === 0 ? (
                    <option value="">كل المواد</option>
                  ) : (
                    subjects.map((subj) => (
                      <option key={subj.id} value={subj.id}>
                        {subj.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>المستوى الدراسي:</span>
                </label>
                <select
                  value={levelId}
                  onChange={(e) => {
                    setLevelId(e.target.value);
                    setLessonPage(1);
                  }}
                  className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                >
                  {availableLevels.map((lvl) => (
                    <option key={lvl.id} value={lvl.id}>
                      {lvl.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid min-w-0 grid-cols-2 gap-3 pt-2 border-t border-gray-100 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 items-end">
              <div className="min-w-0">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
                    <Filter className="w-4 h-4 text-blue-600" />
                    <span>حالة الحضور:</span>
                  </label>
                  {hasActiveLessonFilters && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('ALL');
                        setPaymentMethodFilter('ALL');
                        setLessonPage(1);
                      }}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs font-bold text-blue-700 hover:bg-blue-50 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>إعادة ضبط</span>
                    </button>
                  )}
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as DailyAttendanceStatusFilter);
                    setLessonPage(1);
                  }}
                  aria-label="تصفية حسب حالة الحضور"
                  className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                >
                  <option value="ALL">الكل</option>
                  <option value="PRESENT">حاضر</option>
                  <option value="ABSENT">غائب</option>
                </select>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                  <span>طريقة الدفع:</span>
                </label>
                <select
                  value={paymentMethodFilter}
                  onChange={(e) => {
                    setPaymentMethodFilter(
                      e.target.value as DailyAttendancePaymentMethodFilter
                    );
                    setLessonPage(1);
                  }}
                  aria-label="تصفية حسب طريقة الدفع"
                  className="min-h-11 w-full max-w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                >
                  <option value="ALL">الكل</option>
                  <option value="SUBSCRIPTION">شهري</option>
                  <option value="PER_LESSON">حصة</option>
                </select>
              </div>

              <div className="min-w-0 flex items-center justify-between gap-2 p-3 bg-blue-50 border border-blue-100 rounded-xl">
                <div className="min-w-0">
                  <span className="text-xs text-blue-800 font-bold">تسلسل الحصة:</span>
                  <div className="text-sm font-extrabold text-blue-900 mt-0.5 truncate">
                    {lessonReportData?.lessonNumber
                      ? `حصة رقم ${formatNumber(lessonReportData.lessonNumber)}`
                      : 'لا توجد حصة مسجلة'}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs text-blue-600 font-bold bg-white px-2 py-1 rounded-md border border-blue-200">
                    {date.slice(0, 7)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* KPIs */}
          <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
            <div className="min-w-0 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs text-gray-500 font-medium block truncate">
                  عدد الحضور الفعلي
                </span>
                <div className="mt-1 text-2xl font-black text-emerald-600 font-mono">
                  {formatNumber(lessonSummary.presentCount)}{' '}
                  <span className="text-xs text-gray-500 font-normal">طالب</span>
                </div>
              </div>
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl shrink-0">
                <CheckCircle className="w-6 h-6" />
              </div>
            </div>

            <div className="min-w-0 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-xs text-gray-500 font-medium block truncate">
                  طلاب مسجلين ولم يتم حضورهم
                </span>
                <div className="mt-1 text-2xl font-black text-amber-600 font-mono">
                  {formatNumber(lessonSummary.absentCount)}{' '}
                  <span className="text-xs text-gray-500 font-normal">طالب</span>
                </div>
              </div>
              <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl shrink-0">
                <HelpCircle className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* Unified Daily Attendance Table & Mobile Cards */}
          <div className="min-w-0 bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <span>كشف الطلاب ({formatNumber(lessonTotal)})</span>
              </h3>
              <span className="text-xs text-gray-500 font-medium">
                إجمالي المسجلين بالدرس: {formatNumber(lessonSummary.totalStudents)} طالب
              </span>
            </div>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-right text-sm">
                <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
                  <tr>
                    <th className="py-3 px-4">رقم الطالب</th>
                    <th className="py-3 px-4">اسم الطالب</th>
                    <th className="py-3 px-4">حالة الحضور</th>
                    <th className="py-3 px-4">طريقة الدفع</th>
                    <th className="py-3 px-4">المسؤول عن التسجيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">
                        جاري تحميل التقرير...
                      </td>
                    </tr>
                  ) : lessonRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400">
                        {lessonReportData && !lessonReportData.lessonExists
                          ? 'لا توجد حصة مسجلة لهذا المستوى في التاريخ المحدد'
                          : 'لا توجد نتائج مطابقة للتصفية المحددة'}
                      </td>
                    </tr>
                  ) : (
                    lessonRows.map((row) => (
                      <tr key={row.id} className="hover:bg-gray-50/50">
                        <td className="py-3 px-4 font-mono font-bold text-gray-600">
                          <bdi dir="ltr">#{formatNumber(row.studentNumber)}</bdi>
                        </td>
                        <td className="py-3 px-4 font-semibold text-gray-900">
                          <div className="flex flex-wrap items-center gap-2">
                            <span>{row.fullName}</span>
                            {row.deletedAt && (
                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                                محذوف
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {row.status === 'PRESENT' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>حاضر</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                              <HelpCircle className="w-3.5 h-3.5" />
                              <span>غائب</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {row.paymentMethod === 'SUBSCRIPTION' ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800">
                              شهري
                            </span>
                          ) : row.paymentMethod === 'PER_LESSON' ? (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                              حصة
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                              غير محدد
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-gray-500">
                          {row.recordedBy?.name || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-2.5 p-3">
              {isLoading ? (
                <p className="py-8 text-center text-sm text-gray-400">جاري تحميل التقرير...</p>
              ) : lessonRows.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">
                  {lessonReportData && !lessonReportData.lessonExists
                    ? 'لا توجد حصة مسجلة لهذا المستوى في التاريخ المحدد'
                    : 'لا توجد نتائج مطابقة للتصفية المحددة'}
                </p>
              ) : (
                lessonRows.map((row) => (
                  <article
                    key={row.id}
                    className="min-w-0 rounded-xl border border-gray-200 p-3 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2 min-w-0">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-bold text-gray-500">
                          <bdi dir="ltr">#{formatNumber(row.studentNumber)}</bdi>
                        </span>
                        <h4 className="font-bold text-sm text-gray-900 break-words">
                          {row.fullName}
                        </h4>
                      </div>
                      {row.status === 'PRESENT' ? (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          حاضر
                        </span>
                      ) : (
                        <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          غائب
                        </span>
                      )}
                    </div>

                    <dl className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-gray-100">
                      <div className="min-w-0">
                        <dt className="text-gray-500">طريقة الدفع</dt>
                        <dd className="mt-1">
                          {row.paymentMethod === 'SUBSCRIPTION' ? (
                            <span className="font-bold text-indigo-700">شهري</span>
                          ) : row.paymentMethod === 'PER_LESSON' ? (
                            <span className="font-bold text-blue-700">حصة</span>
                          ) : (
                            <span className="font-semibold text-gray-500">غير محدد</span>
                          )}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-gray-500">المسؤول عن التسجيل</dt>
                        <dd className="mt-1 break-words font-semibold text-gray-700">
                          {row.recordedBy?.name || '-'}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))
              )}
            </div>

            {lessonTotal > 0 && (
              <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/50 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gray-500 sm:justify-start">
                  <span>
                    عرض {formatNumber((lessonPage - 1) * lessonPageSize + 1)} إلى{' '}
                    {formatNumber(Math.min(lessonPage * lessonPageSize, lessonTotal))} من{' '}
                    {formatNumber(lessonTotal)} طالب
                  </span>
                  <label className="flex items-center gap-2">
                    <span>لكل صفحة:</span>
                    <select
                      value={lessonPageSize}
                      onChange={(event) => {
                        setLessonPageSize(Number(event.target.value));
                        setLessonPage(1);
                      }}
                      className="min-h-10 rounded-lg border border-gray-200 bg-white px-2 text-xs font-bold"
                    >
                      <option value={20}>20</option>
                    </select>
                  </label>
                </div>

                {lessonTotalPages > 1 && (
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={lessonPage <= 1 || isLoading}
                      onClick={() => setLessonPage((prev) => Math.max(1, prev - 1))}
                      className="min-h-10 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 disabled:opacity-50 cursor-pointer"
                    >
                      السابق
                    </button>
                    <span className="px-1 text-xs font-bold text-gray-700 font-mono">
                      {formatNumber(lessonPage)} / {formatNumber(lessonTotalPages)}
                    </span>
                    <button
                      type="button"
                      disabled={lessonPage >= lessonTotalPages || isLoading}
                      onClick={() =>
                        setLessonPage((prev) => Math.min(lessonTotalPages, prev + 1))
                      }
                      className="min-h-10 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 disabled:opacity-50 cursor-pointer"
                    >
                      التالي
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Student Cumulative Attendance Report View (SRS v2.0) */
        <div className="space-y-6">
          {/* Student Search */}
          <div className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-6">
            <label className="block text-sm font-bold text-gray-800">
              اختار الطالب عشان تعرض تقرير الحضور والغياب
            </label>
            <div className="relative">
              <Search className="w-5 h-5 absolute right-4 top-3.5 text-gray-400" />
              <input
                type="text"
                value={studentSearchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setStudentSearchQuery(val);
                  if (!val.trim()) {
                    setStudentSearchResults([]);
                  }
                }}
                placeholder="دوّر باسم الطالب أو رقم الموبايل..."
                className="min-h-11 w-full min-w-0 pr-12 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600 transition-all font-medium"
              />
            </div>

            {isSearchingStudent && (
              <div className="text-xs text-gray-500 py-2">جاري البحث عن الطلاب...</div>
            )}

            {studentSearchResults.length > 0 && (
              <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white shadow-lg overflow-hidden max-h-60 overflow-y-auto">
                {studentSearchResults.map((stu) => (
                  <button
                    key={stu.id}
                    type="button"
                    onClick={() => handleSelectStudent(stu)}
                    className="min-h-14 w-full min-w-0 text-right p-3 hover:bg-blue-50/50 flex items-center gap-3 text-sm transition-colors cursor-pointer"
                  >
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-gray-600 bg-gray-100 px-2 py-0.5 rounded-lg text-xs">
                        <bdi dir="ltr">#{formatNumber(stu.studentNumber)}</bdi>
                      </span>
                      <span className="min-w-0 break-words font-bold text-gray-900">{stu.fullName}</span>
                      {stu.combination && (
                        <span className="text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                          {stu.combination}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-blue-600 font-bold">عرض التقرير ←</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Student Attendance Report Content */}
          {studentReport && (
            <div className="space-y-6">
              {/* Student Header */}
              <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white p-5 sm:p-6 rounded-2xl shadow-md flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono bg-white/20 px-2.5 py-0.5 rounded-lg text-xs">
                      <bdi dir="ltr">#{formatNumber(studentReport.student.studentNumber)}</bdi>
                    </span>
                    <h2 className="min-w-0 break-words text-xl font-bold">{studentReport.student.fullName}</h2>
                    {studentReport.student.deletedAt && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-200 text-rose-900 text-[10px] font-bold">
                        محذوف من السجل النشط
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-blue-200 mt-1">
                    المستوى: {studentReport.student.combination || (studentReport.student.levelName ? `${studentReport.student.subjectName || ''} - ${studentReport.student.levelName}` : 'المستوى الحالي')}
                  </p>
                </div>

                <div className="w-full border-t border-white/15 pt-3 text-right sm:w-auto sm:border-0 sm:pt-0">
                  <span className="text-xs text-blue-300">نسبة الحضور في {studentReportMonth}</span>
                  <div className="text-2xl font-black font-mono text-emerald-400">
                    {monthlyStudentAttendanceSummary.totalHeld > 0
                      ? `${Math.round(
                          (monthlyStudentAttendanceSummary.totalAttended /
                            monthlyStudentAttendanceSummary.totalHeld) *
                            100
                        )}%`
                      : '0%'}
                  </div>
                </div>
              </div>

              {/* Summary Cards */}
              <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <div className="min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs">
                  <span className="text-xs text-gray-500 font-bold">إجمالي الحصص المنعقدة:</span>
                  <div className="mt-1 break-words text-xl font-black text-gray-900 font-mono sm:text-2xl">
                    {monthlyStudentAttendanceSummary.totalHeld} حصة
                  </div>
                </div>

                <div className="min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs">
                  <span className="text-xs text-emerald-700 font-bold">عدد مرات الحضور:</span>
                  <div className="mt-1 break-words text-xl font-black text-emerald-600 font-mono sm:text-2xl">
                    {monthlyStudentAttendanceSummary.totalAttended} مرة
                  </div>
                </div>

                <div className="min-w-0 bg-white p-4 sm:p-5 rounded-2xl border border-gray-200 shadow-xs">
                  <span className="text-xs text-rose-700 font-bold">عدد مرات الغياب:</span>
                  <div className="mt-1 break-words text-xl font-black text-rose-600 font-mono sm:text-2xl">
                    {monthlyStudentAttendanceSummary.totalAbsent} مرة
                  </div>
                </div>
              </div>

              {/* Chronological List of Lessons */}
              <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-blue-600" />
                    <span>سجل حضور الطالب للشهر</span>
                  </h3>
                  <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-gray-600 sm:flex-row sm:items-center">
                      <span>الشهر</span>
                      <input
                        type="month"
                        value={studentReportMonth}
                        onChange={(event) => {
                          const month = event.target.value;
                          setStudentReportMonth(month);
                          setStudentReportPage(1);
                          if (selectedStudent) {
                            fetchStudentReport(selectedStudent.id, {
                              month,
                              page: 1,
                              pageSize: studentReportPageSize,
                              subjectId: studentReportSubjectId,
                            });
                          }
                        }}
                        lang="ar"
                        dir="ltr"
                        className="min-h-11 w-full min-w-0 max-w-full rounded-lg border border-gray-200 bg-white px-2 text-xs sm:w-auto"
                        aria-label="تصفية تقرير الحضور حسب الشهر"
                      />
                    </label>
                    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-gray-600 sm:flex-row sm:items-center">
                      <span>المادة</span>
                      <select
                        value={studentReportSubjectId}
                        onChange={(event) => {
                          const subjectId = event.target.value;
                          setStudentReportSubjectId(subjectId);
                          setStudentReportPage(1);
                          if (selectedStudent) {
                            fetchStudentReport(selectedStudent.id, {
                              month: studentReportMonth,
                              page: 1,
                              pageSize: studentReportPageSize,
                              subjectId,
                            });
                          }
                        }}
                        className="min-h-11 w-full min-w-0 max-w-full rounded-lg border border-gray-200 bg-white px-2 text-xs sm:w-auto sm:max-w-48"
                        aria-label="تصفية تقرير الحضور حسب المادة"
                      >
                        <option value="">كل المواد</option>
                        {reportSubjectOptions.map((subject) => (
                          <option key={subject.subjectId} value={subject.subjectId}>
                            {subject.subjectName}
                          </option>
                        ))}
                      </select>
                    </label>
                    <span className="text-xs text-gray-500">
                      {studentReportTotal} حصة
                    </span>
                  </div>
                </div>

                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-right text-sm">
                    <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
                      <tr>
                        <th className="py-3 px-4">تاريخ الحصة</th>
                        <th className="py-3 px-4">المادة</th>
                        <th className="py-3 px-4">رقم الحصة بالشهر</th>
                        <th className="py-3 px-4">المسؤول عن التسجيل</th>
                        <th className="py-3 px-4">حالة الحضور</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(() => {
                        if (monthlyStudentAttendanceRecords.length === 0) {
                          return (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-gray-400">
                                لا توجد حصص مسجلة لهذا الطالب في شهر {studentReportMonth}
                              </td>
                            </tr>
                          );
                        }
                        return monthlyStudentAttendanceRecords.map((rec) => {
                          const lessonNum = rec.lessonNumber ?? rec.monthlyLessonNumber ?? '-';
                          const recorder = rec.recordedBy?.name ?? rec.recordedByName ?? '-';
                          return (
                            <tr key={rec.lessonId} className="hover:bg-gray-50/50">
                              <td className="py-3 px-4 font-mono font-bold text-gray-700">
                                {rec.date}
                              </td>
                              <td className="py-3 px-4 text-xs font-semibold text-gray-700">
                                {rec.subjectName || '-'}
                              </td>
                              <td className="py-3 px-4">
                                <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-800 text-xs font-black">
                                  حصة رقم {lessonNum}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-xs text-gray-500">
                                {recorder}
                              </td>
                              <td className="py-3 px-4">
                                {rec.status === 'PRESENT' ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                    <CheckCircle className="w-3.5 h-3.5" />
                                    <span>حاضر</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>غائب</span>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>

                <div className="md:hidden space-y-2 p-3">
                  {monthlyStudentAttendanceRecords.length === 0 ? (
                    <p className="py-6 text-center text-sm text-gray-400">
                      لا توجد حصص مسجلة لهذا الطالب في شهر {studentReportMonth}
                    </p>
                  ) : (
                    monthlyStudentAttendanceRecords.map((record) => (
                      <article
                        key={record.lessonId}
                        className="min-w-0 rounded-xl border border-gray-200 p-3"
                      >
                        <dl className="grid grid-cols-2 gap-3 text-xs">
                          <div className="min-w-0">
                            <dt className="text-gray-500">تاريخ الحصة</dt>
                            <dd className="mt-1 break-words font-mono font-bold text-gray-800">
                              {record.date}
                            </dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-gray-500">المادة</dt>
                            <dd className="mt-1 break-words font-semibold text-gray-800">
                              {record.subjectName || '-'}
                            </dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-gray-500">رقم الحصة بالشهر</dt>
                            <dd className="mt-1 break-words font-bold text-blue-800">
                              حصة {record.lessonNumber ?? record.monthlyLessonNumber ?? '-'}
                            </dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-gray-500">المسؤول عن التسجيل</dt>
                            <dd className="mt-1 break-words font-semibold text-gray-700">
                              {record.recordedBy?.name ?? record.recordedByName ?? '-'}
                            </dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-gray-500">حالة الحضور</dt>
                            <dd className="mt-1">
                              {record.status === 'PRESENT' ? (
                                <span className="font-bold text-emerald-700">حاضر</span>
                              ) : (
                                <span className="font-bold text-rose-700">غائب</span>
                              )}
                            </dd>
                          </div>
                        </dl>
                      </article>
                    ))
                  )}
                </div>

                {studentReportTotal > 0 && (
                  <div className="flex flex-col gap-3 border-t border-gray-100 bg-gray-50/50 px-3 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-gray-500 sm:justify-start">
                      <span>
                        عرض {(studentReportPage - 1) * studentReportPageSize + 1} إلى{' '}
                        {Math.min(studentReportPage * studentReportPageSize, studentReportTotal)} من{' '}
                        {studentReportTotal} حصة
                      </span>
                      <label className="flex items-center gap-2">
                        <span>لكل صفحة:</span>
                        <select
                          value={studentReportPageSize}
                          onChange={(event) => {
                            const pageSize = Number(event.target.value);
                            setStudentReportPageSize(pageSize);
                            setStudentReportPage(1);
                            if (selectedStudent) {
                              fetchStudentReport(selectedStudent.id, {
                                month: studentReportMonth,
                                page: 1,
                                pageSize,
                                subjectId: studentReportSubjectId,
                              });
                            }
                          }}
                          className="min-h-10 rounded-lg border border-gray-200 bg-white px-2 text-xs font-bold"
                        >
                          <option value={20}>20</option>
                        </select>
                      </label>
                    </div>
                    {studentReportTotalPages > 1 && (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          disabled={studentReportPage <= 1 || isLoading}
                          onClick={() => {
                            const page = Math.max(1, studentReportPage - 1);
                            setStudentReportPage(page);
                            if (selectedStudent) {
                              fetchStudentReport(selectedStudent.id, {
                                month: studentReportMonth,
                                page,
                                pageSize: studentReportPageSize,
                                subjectId: studentReportSubjectId,
                              });
                            }
                          }}
                          className="min-h-10 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 disabled:opacity-50"
                        >
                          السابق
                        </button>
                        <span className="px-1 text-xs font-bold text-gray-700">
                          {studentReportPage} / {studentReportTotalPages}
                        </span>
                        <button
                          type="button"
                          disabled={studentReportPage >= studentReportTotalPages || isLoading}
                          onClick={() => {
                            const page = Math.min(
                              studentReportTotalPages,
                              studentReportPage + 1
                            );
                            setStudentReportPage(page);
                            if (selectedStudent) {
                              fetchStudentReport(selectedStudent.id, {
                                month: studentReportMonth,
                                page,
                                pageSize: studentReportPageSize,
                                subjectId: studentReportSubjectId,
                              });
                            }
                          }}
                          className="min-h-10 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 disabled:opacity-50"
                        >
                          التالي
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AttendanceReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center py-24">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <AttendanceReportContent />
    </Suspense>
  );
}

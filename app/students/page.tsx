'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import {
  getCachedStudentsPage,
  getCachedSubjects,
  getDirectoryCacheVersion,
  setCachedStudentsPage,
  setCachedSubjects,
} from '@/lib/students-cache';
import { Student, PaginatedResult, Subject, Level, StudentStatus } from '@/lib/types';
import { formatEGP, formatNumber } from '@/lib/format';
import { downloadCSV } from '@/lib/csv';
import { Alert } from '@/components/Alert';
import {
  Search,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  X,
  Download,
  AlertCircle,
  CheckCircle2,
  Users,
  Building,
} from 'lucide-react';

interface StudentsListResponse extends PaginatedResult<Student> {
  pagination?: {
    totalPages?: number;
    totalItems?: number;
  };
}

function getCairoTodayDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default function StudentsPage() {
  useProtected();

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedLevelId, setSelectedLevelId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StudentStatus>('ALL');
  const [debtFilter, setDebtFilter] = useState<'ALL' | 'DEBT' | 'CLEAR'>('ALL');

  // Pagination states
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedSubjectId) params.set('subjectId', selectedSubjectId);
    if (selectedLevelId) params.set('levelId', selectedLevelId);
    if (statusFilter !== 'ALL') params.set('status', statusFilter);
    if (debtFilter === 'DEBT') params.set('hasDebt', 'true');
    if (debtFilter === 'CLEAR') params.set('hasDebt', 'false');
    params.set('page', page.toString());
    params.set('pageSize', pageSize.toString());
    return params.toString();
  }, [searchQuery, selectedSubjectId, selectedLevelId, statusFilter, debtFilter, page, pageSize]);

  const initialCachedStudents = getCachedStudentsPage(queryString);
  const initialCachedSubjects = getCachedSubjects();

  // Data states (hydrated immediately from cache when returning with unchanged state)
  const [students, setStudents] = useState<Student[]>(() => initialCachedStudents?.data ?? []);
  const [subjects, setSubjects] = useState<Subject[]>(() => initialCachedSubjects ?? []);
  const [isLoading, setIsLoading] = useState(() => !initialCachedStudents);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(() => initialCachedStudents?.totalPages ?? 1);
  const [total, setTotal] = useState(() => initialCachedStudents?.total ?? 0);

  // Load subjects and their levels for cascading filters (skip if cached and fresh)
  useEffect(() => {
    if (getCachedSubjects()) {
      return;
    }
    let cancelled = false;
    const cacheVersion = getDirectoryCacheVersion();
    async function loadSubjects() {
      try {
        const data = await api.get<Subject[]>('/subjects');
        const list = data || [];
        setCachedSubjects(list, cacheVersion);
        if (!cancelled) {
          setSubjects(list);
        }
      } catch (err) {
        console.error('Failed to load subjects for filter:', err);
      }
    }
    loadSubjects();
    return () => {
      cancelled = true;
    };
  }, []);

  // Compute available levels for the currently selected subject.
  // Levels are shared across subjects, so de-duplicate by level id.
  const availableLevels = useMemo(() => {
    const byId = new Map<string, Level>();
    const source = selectedSubjectId
      ? subjects.filter((subj) => subj.id === selectedSubjectId)
      : subjects;
    source.forEach((subj) => {
      (subj.levels || []).forEach((lvl) => {
        if ((lvl as { isOffered?: boolean }).isOffered === false) return;
        if (!byId.has(lvl.id)) {
          byId.set(lvl.id, { ...lvl, subject: subj });
        }
      });
    });
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  }, [subjects, selectedSubjectId]);

  // When subject changes, reset level if not in available levels
  const handleSubjectChange = (subjectId: string) => {
    setSelectedSubjectId(subjectId);
    setPage(1);
    if (!subjectId) {
      setSelectedLevelId('');
    } else {
      const subject = subjects.find((s) => s.id === subjectId);
      const hasCurrentLevel = subject?.levels?.some((l) => l.id === selectedLevelId);
      if (!hasCurrentLevel) {
        setSelectedLevelId('');
      }
    }
  };

  // Active filters count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (searchQuery.trim()) count++;
    if (selectedSubjectId) count++;
    if (selectedLevelId) count++;
    if (statusFilter !== 'ALL') count++;
    if (debtFilter !== 'ALL') count++;
    return count;
  }, [searchQuery, selectedSubjectId, selectedLevelId, statusFilter, debtFilter]);

  // Reset all filters
  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedSubjectId('');
    setSelectedLevelId('');
    setStatusFilter('ALL');
    setDebtFilter('ALL');
    setPage(1);
  };

  // Fetch students with cache check and search debounce
  useEffect(() => {
    let cancelled = false;
    const cacheVersion = getDirectoryCacheVersion();

    const loadStudents = async () => {
      const cached = getCachedStudentsPage(queryString);
      if (cached) {
        const cachedTotalPages = Math.max(1, cached.totalPages);
        if (page > cachedTotalPages) {
          if (!cancelled) setPage(cachedTotalPages);
          return;
        }
        if (!cancelled) {
          setStudents(cached.data);
          setTotalPages(cachedTotalPages);
          setTotal(cached.total);
          setError(null);
          setIsLoading(false);
        }
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const res = await api.get<StudentsListResponse>(`/students?${queryString}`);
        const rows = res.data || [];
        const resolvedTotalPages = Math.max(1, res.totalPages || res.pagination?.totalPages || 1);
        const resolvedTotal = res.total ?? res.pagination?.totalItems ?? rows.length;
        if (page > resolvedTotalPages) {
          if (!cancelled) setPage(resolvedTotalPages);
          return;
        }
        setCachedStudentsPage(queryString, {
          data: rows,
          total: resolvedTotal,
          totalPages: resolvedTotalPages,
        }, cacheVersion);
        if (!cancelled) {
          setStudents(rows);
          setTotalPages(resolvedTotalPages);
          setTotal(resolvedTotal);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getArabicErrorMessage(err, 'تعذر تحميل قائمة الطلاب'));
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    const delayMs = searchQuery.trim() && !getCachedStudentsPage(queryString) ? 300 : 0;
    const timer = setTimeout(() => {
      void loadStudents();
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [queryString, searchQuery]);

  // Export current filtered list to CSV
  const handleExportCSV = () => {
    const headers = [
      'رقم الطالب',
      'اسم الطالب',
      'المستوى الدراسي',
      'المواد المسجلة (رقم المادة)',
      'هاتف الطالب',
      'هاتف ولي الأمر',
      'اسم ولي الأمر',
      'المدرسة',
      'الحالة',
      'الرصيد المستحق (ج.م)',
    ];

    const rows = students.map((s) => {
      const subjectLabels = (s.subjects ?? []).map(
        (subject) => `${subject.subjectName} (#${subject.subjectStudentNumber})`
      );
      return [
        s.studentNumber,
        s.fullName,
        s.levelName || s.currentLevel?.name || '-',
        subjectLabels.join(' / ') || s.subjectName || '-',
        s.studentPhone || '',
        s.guardianPhone || '',
        s.guardianName || '',
        s.school || '',
        s.status === 'ACTIVE' ? 'نشط' : 'غير نشط',
        s.outstandingBalance || 0,
      ];
    });

    downloadCSV(`دليل_الطلاب_${getCairoTodayDate()}`, headers, rows);
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-200/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">سجل الطلاب</h1>
            <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2.5 py-0.5 rounded-full">
              {formatNumber(total)} طالب
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            البحث والتصفية وإدارة ملفات الطلاب والمستويات الدراسية والمديونيات
          </p>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={students.length === 0}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 shadow-xs transition-all hover:bg-gray-50 disabled:opacity-50 sm:flex-none"
            title="تصدير النتائج إلى ملف Excel / CSV"
          >
            <Download className="w-4 h-4 text-gray-500" />
            <span>تصدير CSV</span>
          </button>

          <Link
            href="/students/new"
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:bg-blue-700 sm:flex-none"
          >
            <UserPlus className="w-4 h-4" />
            <span>تسجيل طالب جديد</span>
          </Link>
        </div>
      </div>

      {/* Advanced Filters Card */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="ابحث بالاسم، برقم الطالب (#12)، أو برقم الهاتف..."
              className="w-full pr-10 pl-4 py-2.5 bg-gray-50/80 border border-gray-200 rounded-xl text-sm focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent outline-hidden transition-all font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPage(1);
                }}
                className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Quick Active Filters Badge and Reset */}
          {activeFiltersCount > 0 && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl transition-colors shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>إعادة ضبط التصفية ({activeFiltersCount})</span>
            </button>
          )}
        </div>

        {/* Filter Selectors Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 border-t border-gray-100">
          {/* Subject Filter */}
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">المادة الدراسية</label>
            <select
              value={selectedSubjectId}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            >
              <option value="">جميع المواد</option>
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                </option>
              ))}
            </select>
          </div>

          {/* Educational Level Filter */}
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">المستوى الدراسي</label>
            <select
              value={selectedLevelId}
              onChange={(e) => {
                setSelectedLevelId(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            >
              <option value="">جميع المستويات</option>
              {availableLevels.map((lvl) => (
                <option key={lvl.id} value={lvl.id}>
                  {!selectedSubjectId && lvl.subject?.name ? `${lvl.subject.name} - ` : ''}
                  {lvl.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">حالة القيد</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'ALL' | StudentStatus);
                setPage(1);
              }}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            >
              <option value="ALL">جميع الحالات</option>
              <option value="ACTIVE">الطلاب النشطون فقط</option>
              <option value="INACTIVE">الطلاب غير النشطين</option>
            </select>
          </div>

          {/* Debt / Balance Filter */}
          <div>
            <label className="block text-xs font-bold text-gray-600 mb-1">الموقف المالي</label>
            <select
              value={debtFilter}
              onChange={(e) => {
                setDebtFilter(e.target.value as 'ALL' | 'DEBT' | 'CLEAR');
                setPage(1);
              }}
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            >
              <option value="ALL">الكل (المدينون والخالصون)</option>
              <option value="DEBT">عليهم مديونيات مستحقة</option>
              <option value="CLEAR">مسدد بالكامل (لا مديونية)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Students Data Table Card */}
      <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
        <div className="divide-y divide-gray-100 md:hidden">
          {isLoading ? (
            <div className="py-12 text-center text-sm font-semibold text-gray-500">
              جاري تحميل الطلاب...
            </div>
          ) : students.length === 0 ? (
            <div className="space-y-3 px-4 py-10 text-center">
              <p className="text-sm font-bold text-gray-700">لا يوجد طلاب مطابقون</p>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-11 rounded-xl bg-blue-50 px-4 text-xs font-bold text-blue-700"
                >
                  إعادة ضبط الفلاتر
                </button>
              )}
            </div>
          ) : (
            students.map((student) => {
              const balance = Number(student.outstandingBalance ?? 0);

              return (
                <div key={student.id} className="flex min-w-0 items-center gap-3 px-3 py-4">
                  <span className="shrink-0 rounded-lg bg-blue-50 px-2 py-1 font-mono text-xs font-bold text-blue-700">
                    #{student.studentNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/students/${student.id}`}
                      className="block break-words text-sm font-bold text-gray-900 hover:text-blue-600"
                    >
                      {student.fullName}
                    </Link>
                    {(student.levelName || student.currentLevel?.name) && (
                      <span className="mt-0.5 block text-[11px] font-semibold text-gray-400">
                        {student.levelName || student.currentLevel?.name}
                        {student.subjects && student.subjects.length > 0
                          ? ` · ${student.subjects.map((subject) => subject.subjectName).join(' / ')}`
                          : ''}
                      </span>
                    )}
                  </div>
                  <span
                    className={`max-w-28 shrink-0 break-words rounded-lg px-2 py-1 text-center text-[11px] font-bold ${
                      balance > 0
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {balance > 0 ? `مستحق ${formatEGP(balance)}` : 'خالص'}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50/80 text-gray-600 text-xs font-bold border-b border-gray-200">
              <tr>
                <th className="py-3.5 px-4 w-24">رقم القيد</th>
                <th className="py-3.5 px-4">اسم الطالب</th>
                <th className="py-3.5 px-4">المستوى والمواد</th>
                <th className="py-3.5 px-4">الموقف المالي</th>
                <th className="py-3.5 px-4">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                      <span className="text-sm font-semibold text-gray-500">
                        جاري تحميل وتصفية الطلاب...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center gap-3 max-w-sm mx-auto">
                      <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-2xl flex items-center justify-center">
                        <Users className="w-6 h-6" />
                      </div>
                      <div className="font-bold text-gray-800 text-base">لا يوجد طلاب مطابقون</div>
                      <p className="text-xs text-gray-500">
                        لم يتم العثور على أي طالب يطابق معايير التصفية الحالية. جرّب تعديل كلمات
                        البحث أو إعادة ضبط الفلاتر.
                      </p>
                      {activeFiltersCount > 0 && (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="mt-2 px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-bold transition-colors"
                        >
                          إعادة ضبط كافة الفلاتر
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                students.map((student) => {
                  const subjectName = student.subjectName || student.currentLevel?.subject?.name;
                  const levelName = student.levelName || student.currentLevel?.name;
                  const balance = Number(student.outstandingBalance ?? 0);

                  return (
                    <tr key={student.id} className="hover:bg-blue-50/30 transition-colors group">
                      {/* Student Number */}
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-700">
                        <span className="inline-block px-2.5 py-1 bg-blue-50 rounded-lg text-xs">
                          #{student.studentNumber}
                        </span>
                      </td>

                      {/* Full Name & School */}
                      <td className="py-3.5 px-4">
                        <Link
                          href={`/students/${student.id}`}
                          className="font-bold text-gray-900 group-hover:text-blue-600 transition-colors text-sm hover:underline"
                        >
                          {student.fullName}
                        </Link>
                        {student.school && (
                          <div className="flex items-center gap-1 text-[11px] text-gray-400 mt-0.5">
                            <Building className="w-3 h-3" />
                            <span>{student.school}</span>
                          </div>
                        )}
                      </td>

                      {/* Subjects & Level */}
                      <td className="py-3.5 px-4 text-gray-700">
                        {subjectName || levelName || (student.subjects?.length ?? 0) > 0 ? (
                          <div className="flex flex-col gap-1">
                            <span className="font-bold text-xs text-gray-800">
                              {levelName || '-'}
                            </span>
                            {student.subjects && student.subjects.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {student.subjects.map((subject) => (
                                  <span
                                    key={`${subject.subjectId}-${subject.subjectStudentNumber}`}
                                    className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600"
                                  >
                                    <span>{subject.subjectName}</span>
                                    <span className="font-mono text-blue-700">
                                      #{subject.subjectStudentNumber}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              subjectName && (
                                <span className="text-[11px] text-gray-400 font-semibold">
                                  {subjectName}
                                </span>
                              )
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">غير محدد</span>
                        )}
                      </td>

                      {/* Financial Balance */}
                      <td className="py-3.5 px-4">
                        {balance > 0 ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-extrabold">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>{formatEGP(balance)}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>خالص</span>
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {student.status === 'ACTIVE' ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700">
                            نشط
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-600">
                            غير نشط
                          </span>
                        )}
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination & Page Size Footer */}
        {total > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50">
            <div className="flex items-center gap-3 text-xs text-gray-500 font-medium">
              <span>
                عرض {(page - 1) * pageSize + 1} إلى {Math.min(page * pageSize, total)} من أصل{' '}
                <strong className="text-gray-900">{total}</strong> طالب
              </span>

              <div className="flex items-center gap-1 mr-4">
                <span>لكل صفحة:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setPage(1);
                  }}
                  className="bg-white border border-gray-200 rounded-lg px-2 py-1 text-xs font-bold outline-hidden"
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || isLoading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-700 text-xs font-bold flex items-center gap-1 transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>السابق</span>
                </button>

                <span className="text-xs font-bold text-gray-700 px-2">
                  {page} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages || isLoading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 disabled:opacity-50 text-gray-700 text-xs font-bold flex items-center gap-1 transition-all"
                >
                  <span>التالي</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

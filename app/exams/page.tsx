'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { Exam, ExamStudent, Subject } from '@/lib/types';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import { CustomSelect } from '@/components/CustomSelect';
import {
  CalendarDays,
  Check,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from 'lucide-react';

function getCairoDate() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function getCairoMonth() {
  return getCairoDate().slice(0, 7);
}

function formatScore(value: string) {
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

interface ExamRosterResponse {
  exam: Exam;
  students: ExamStudent[];
}

export default function ExamsPage() {
  useProtected();

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [subjectId, setSubjectId] = useState('');
  const [levelId, setLevelId] = useState('');
  const [month, setMonth] = useState(getCairoMonth);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [roster, setRoster] = useState<ExamStudent[]>([]);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formSubjectId, setFormSubjectId] = useState('');
  const [formLevelId, setFormLevelId] = useState('');
  const [title, setTitle] = useState('');
  const [examDate, setExamDate] = useState(getCairoDate);
  const [maxScore, setMaxScore] = useState('100');
  const [isLoadingStructure, setIsLoadingStructure] = useState(true);
  const [isLoadingExams, setIsLoadingExams] = useState(false);
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const rosterRequestRef = useRef(0);

  const formSubject = subjects.find((subject) => subject.id === formSubjectId);
  const availableLevels = useMemo(
    () =>
      (formSubject?.levels ?? []).filter(
        (level) => level.isActive && (level as { isOffered?: boolean }).isOffered !== false
      ),
    [formSubject]
  );
  const filterSubject = subjects.find((subject) => subject.id === subjectId);
  const filterLevels = useMemo(
    () =>
      (filterSubject?.levels ?? []).filter(
        (level) => level.isActive && (level as { isOffered?: boolean }).isOffered !== false
      ),
    [filterSubject]
  );
  const selectedExam = exams.find((exam) => exam.id === selectedExamId) ?? null;
  const displayedExams = useMemo(
    () => exams.filter((exam) => !levelId || exam.levelId === levelId),
    [exams, levelId]
  );

  useEffect(() => {
    async function loadSubjects() {
      try {
        const data = await api.get<Subject[]>('/subjects');
        const activeSubjects = (data ?? []).filter((subject) => subject.isActive);
        setSubjects(activeSubjects);
        const firstSubject = activeSubjects[0];
        setSubjectId(firstSubject?.id ?? '');
      } catch (err) {
        setError(getArabicErrorMessage(err, 'تعذر تحميل المواد والمستويات'));
      } finally {
        setIsLoadingStructure(false);
      }
    }
    loadSubjects();
  }, []);

  const loadExamRoster = useCallback(async (examId: string) => {
    const requestId = ++rosterRequestRef.current;
    if (!examId) {
      setRoster([]);
      setScores({});
      setIsLoadingRoster(false);
      return;
    }
    try {
      setIsLoadingRoster(true);
      setError(null);
      const data = await api.get<ExamRosterResponse>(`/exams/${examId}/students`);
      if (requestId !== rosterRequestRef.current) return;
      setRoster(data.students);
      setScores(
        Object.fromEntries(data.students.map((student) => [student.id, student.score ?? '']))
      );
    } catch (err) {
      if (requestId !== rosterRequestRef.current) return;
      setRoster([]);
      setScores({});
      setError(getArabicErrorMessage(err, 'تعذر تحميل قائمة الطلاب للامتحان'));
    } finally {
      if (requestId === rosterRequestRef.current) setIsLoadingRoster(false);
    }
  }, []);

  const selectExam = useCallback((examId: string) => {
    setSelectedExamId(examId);
    loadExamRoster(examId);
  }, [loadExamRoster]);

  useEffect(() => {
    if (isLoadingStructure || !month) {
      return;
    }
    let cancelled = false;
    async function loadExams() {
      try {
        setIsLoadingExams(true);
        setError(null);
        const params = new URLSearchParams({ month });
        if (subjectId) params.set('subjectId', subjectId);
        const data = await api.get<Exam[]>(`/exams?${params.toString()}`);
        if (cancelled) return;
        setExams(data ?? []);
      } catch (err) {
        if (!cancelled) {
          setExams([]);
          setError(getArabicErrorMessage(err, 'تعذر تحميل قائمة الامتحانات'));
        }
      } finally {
        if (!cancelled) setIsLoadingExams(false);
      }
    }
    loadExams();
    return () => {
      cancelled = true;
    };
  }, [subjectId, month, isLoadingStructure]);

  const handleFilterSubjectChange = (nextSubjectId: string) => {
    setSubjectId(nextSubjectId);
    setLevelId('');
    setExams([]);
    selectExam('');
  };

  const handleOpenCreateForm = () => {
    const preferredSubjectId = subjectId || subjects[0]?.id || '';
    const preferredSubject = subjects.find((subject) => subject.id === preferredSubjectId);
    setFormSubjectId(preferredSubjectId);
    setFormLevelId(preferredSubject?.levels?.find((level) => level.isActive)?.id ?? '');
    setError(null);
    setShowCreateForm(true);
  };

  const handleCreateExam = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!formSubjectId || !formLevelId) {
      setError('يرجى اختيار المادة والمستوى أولاً');
      return;
    }
    const parsedMaxScore = Number(maxScore);
    if (!Number.isFinite(parsedMaxScore) || parsedMaxScore <= 0) {
      setError('يرجى إدخال درجة نهائية أكبر من صفر');
      return;
    }
    try {
      setIsCreating(true);
      setError(null);
      setSuccess(null);
      const exam = await api.post<Exam>('/exams', {
        subjectId: formSubjectId,
        levelId: formLevelId,
        title: title.trim(),
        date: examDate,
        maxScore: parsedMaxScore,
      });
      setSubjectId(exam.subjectId);
      setMonth(exam.month);
      setTitle('');
      setExams((current) =>
        [exam, ...current.filter((item) => item.id !== exam.id)].sort((a, b) =>
          b.date.localeCompare(a.date)
        )
      );
      selectExam('');
      setShowCreateForm(false);
      setSuccess('تم إنشاء الامتحان بنجاح');
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إنشاء الامتحان'));
    } finally {
      setIsCreating(false);
    }
  };

  const handleSaveGrades = async () => {
    if (!selectedExam) return;
    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);
      const data = await api.put<ExamRosterResponse>(`/exams/${selectedExam.id}/results`, {
        results: roster.map((student) => {
          const value = scores[student.id]?.trim() ?? '';
          return {
            studentId: student.id,
            score: value === '' ? null : Number(value),
          };
        }),
      });
      setRoster(data.students);
      setScores(
        Object.fromEntries(data.students.map((student) => [student.id, student.score ?? '']))
      );
      setSuccess('تم حفظ الدرجات بنجاح، والطلاب بلا درجة مسجلون كغائبين');
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر حفظ درجات الامتحان'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExam = async () => {
    if (!selectedExam) return;
    try {
      setIsDeleting(true);
      setError(null);
      await api.delete(`/exams/${selectedExam.id}`);
      setShowDeleteConfirm(false);
      selectExam('');
      setExams((current) => current.filter((exam) => exam.id !== selectedExam.id));
      setSuccess('تم حذف الامتحان ودرجاته');
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر حذف الامتحان'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6 overflow-x-hidden">
      <header className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-gray-900">الامتحانات والدرجات</h1>
          <p className="mt-1 text-sm text-gray-500">
            اختر امتحاناً لتسجيل الدرجات؛ والطالب دون درجة يظهر غائباً.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenCreateForm}
          disabled={isLoadingStructure || subjects.length === 0}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          إنشاء امتحان جديد
        </button>
      </header>

      {error && !showCreateForm && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {showCreateForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs sm:p-4"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && !isCreating) setShowCreateForm(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-exam-title"
            className="max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-gray-100 bg-white p-4 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
                <h2 id="create-exam-title" className="font-bold text-gray-900">
                  بيانات الامتحان
                </h2>
              <button
                type="button"
                disabled={isCreating}
                onClick={() => setShowCreateForm(false)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                  aria-label="إغلاق"
              >
                  <X className="h-5 w-5" />
              </button>
            </div>
            {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
            <form onSubmit={handleCreateExam} className="mt-4 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="min-w-0 text-xs font-bold text-gray-700">
            اسم الامتحان
            <input
              required
              maxLength={160}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="مثال: امتحان الشهر"
              className="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm font-medium outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
            />
          </label>
          <label className="min-w-0 text-xs font-bold text-gray-700">
            المادة
            <CustomSelect
              value={formSubjectId}
              onChange={(nextSubjectId) => {
                const nextSubject = subjects.find((subject) => subject.id === nextSubjectId);
                setFormSubjectId(nextSubjectId);
                setFormLevelId(nextSubject?.levels?.find((level) => level.isActive)?.id ?? '');
              }}
              disabled={isLoadingStructure}
              placeholder="اختر المادة"
              ariaLabel="المادة"
              options={subjects.map((subject) => ({ value: subject.id, label: subject.name }))}
            />
          </label>
          <label className="min-w-0 text-xs font-bold text-gray-700">
            المستوى
            <CustomSelect
              value={formLevelId}
              onChange={setFormLevelId}
              disabled={!availableLevels.length}
              placeholder="اختر المستوى"
              ariaLabel="المستوى"
              options={availableLevels.map((level) => ({ value: level.id, label: level.name }))}
            />
          </label>
          <label className="min-w-0 text-xs font-bold text-gray-700">
            تاريخ الامتحان
            <input
              required
              type="date"
              value={examDate}
              onChange={(event) => setExamDate(event.target.value)}
              className="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm outline-hidden"
            />
          </label>
          <label className="min-w-0 text-xs font-bold text-gray-700">
            الدرجة النهائية
            <input
              required
              type="number"
              min="0.01"
              max="99999999.99"
              step="0.01"
              value={maxScore}
              onChange={(event) => setMaxScore(event.target.value)}
              className="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 font-mono text-sm outline-hidden"
            />
          </label>
          <button
            type="submit"
            disabled={isCreating || isLoadingStructure || !formSubjectId || !formLevelId}
            className="min-h-11 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-50 sm:col-span-2 lg:col-span-3"
          >
            {isCreating ? 'جاري إنشاء الامتحان...' : 'إنشاء الامتحان'}
          </button>
            </form>
          </section>
        </div>
      )}

      <section className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="border-b border-gray-100 pb-4">
          <div>
            <h2 className="flex items-center gap-2 font-bold text-gray-900">
              <CalendarDays className="h-5 w-5 text-indigo-600" />
              الامتحانات المسجلة
            </h2>
            <p className="mt-1 text-xs text-gray-500">اختر امتحاناً لعرض الطلاب وتسجيل الدرجات</p>
          </div>
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="min-w-0 text-xs font-bold text-gray-600">
              المادة
              <CustomSelect
                value={subjectId}
                onChange={handleFilterSubjectChange}
                disabled={isLoadingStructure}
                placeholder="كل المواد"
                ariaLabel="تصفية الامتحانات حسب المادة"
                options={[
                  { value: '', label: 'كل المواد' },
                  ...subjects.map((subject) => ({ value: subject.id, label: subject.name })),
                ]}
              />
            </label>
            <label className="min-w-0 text-xs font-bold text-gray-600">
              المستوى
              <CustomSelect
                value={levelId}
                onChange={(nextLevelId) => {
                  setLevelId(nextLevelId);
                  selectExam('');
                }}
                disabled={!subjectId || !filterLevels.length}
                placeholder="كل المستويات"
                ariaLabel="تصفية الامتحانات حسب المستوى"
                options={[
                  { value: '', label: 'كل المستويات' },
                  ...filterLevels.map((level) => ({ value: level.id, label: level.name })),
                ]}
              />
            </label>
            <label className="min-w-0 text-xs font-bold text-gray-600">
              الشهر
              <input
                type="month"
                value={month}
                onChange={(event) => {
                  setMonth(event.target.value);
                  setExams([]);
                  selectExam('');
                }}
                className="mt-1 min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 text-sm"
                aria-label="تصفية الامتحانات حسب الشهر"
              />
            </label>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {isLoadingExams ? (
            <p className="col-span-full py-6 text-center text-sm text-gray-500">جاري تحميل الامتحانات...</p>
          ) : displayedExams.length === 0 ? (
            <p className="col-span-full py-6 text-center text-sm text-gray-500">
              مفيش امتحانات في شهر {month} ضمن التصفية المحددة.
            </p>
          ) : (
            displayedExams.map((exam) => (
              <button
                key={exam.id}
                type="button"
                onClick={() => selectExam(exam.id)}
                className={`min-w-0 rounded-xl border p-4 text-right transition-colors ${
                  selectedExamId === exam.id
                    ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-100'
                    : 'border-gray-200 bg-white hover:border-blue-300'
                }`}
              >
                <span className="flex min-w-0 items-start justify-between gap-2">
                  <span className="min-w-0 break-words font-bold text-gray-900">{exam.title}</span>
                  {selectedExamId === exam.id && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
                </span>
                <span className="mt-2 block font-mono text-xs text-gray-500">{exam.date}</span>
                <span className="mt-1 block break-words text-xs text-gray-600">
                  {exam.subject.name} — {exam.level.name}
                </span>
                <span className="mt-1 block text-xs text-gray-500">
                  الدرجة النهائية: {formatScore(exam.maxScore)}
                </span>
              </button>
            ))
          )}
        </div>
      </section>

      {selectedExam && (
        <section className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h2 className="break-words text-lg font-extrabold text-gray-900">{selectedExam.title}</h2>
              <p className="mt-1 text-xs text-gray-500">
                {selectedExam.subject.name} - {selectedExam.level.name} · {selectedExam.date} · الدرجة النهائية{' '}
                {formatScore(selectedExam.maxScore)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!roster.length || isSaving || isLoadingRoster}
                onClick={handleSaveGrades}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50 sm:flex-none"
              >
                <Save className="h-4 w-4" />
                حفظ الدرجات
              </button>
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 text-sm font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-4 w-4" />
                حذف
              </button>
            </div>
          </div>

          <p className="flex items-center gap-2 text-xs text-gray-500">
            <Users className="h-4 w-4" />
            الدرجة الفارغة تعني «غائب»، ويمكن حذف درجة محفوظة بتركها فارغة ثم حفظ التغييرات.
          </p>

          {isLoadingRoster ? (
            <p className="py-8 text-center text-sm text-gray-500">جاري تحميل الطلاب...</p>
          ) : roster.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              لا يوجد طلاب نشطون ومسجلون في هذا المستوى بتاريخ الامتحان.
            </p>
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
              {roster.map((student) => {
                const hasScore = (scores[student.id] ?? '').trim() !== '';
                return (
                  <article
                    key={student.id}
                    className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 p-3"
                  >
                    <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-1 font-mono text-xs font-bold text-gray-700">
                      #{student.studentNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-bold text-gray-900">{student.fullName}</p>
                      <span className={`mt-1 inline-block text-xs font-bold ${hasScore ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {hasScore ? 'تم تسجيل الدرجة' : 'غائب - لا توجد درجة'}
                      </span>
                    </div>
                    <label className="w-24 shrink-0 text-[10px] font-bold text-gray-500">
                      الدرجة
                      <input
                        type="number"
                        min="0"
                        max={selectedExam.maxScore}
                        step="0.01"
                        inputMode="decimal"
                        value={scores[student.id] ?? ''}
                        onChange={(event) =>
                          setScores((current) => ({
                            ...current,
                            [student.id]: event.target.value,
                          }))
                        }
                        aria-label={`درجة ${student.fullName}`}
                        className="mt-1 min-h-11 w-full rounded-lg border border-gray-200 bg-gray-50 px-2 text-center font-mono text-sm text-gray-900 outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                      />
                    </label>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <ConfirmModal
        isOpen={showDeleteConfirm}
        title="حذف الامتحان"
        message="سيتم حذف الامتحان وجميع الدرجات المرتبطة به. هل تريد المتابعة؟"
        confirmText="حذف الامتحان"
        isDanger
        isLoading={isDeleting}
        onConfirm={handleDeleteExam}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}

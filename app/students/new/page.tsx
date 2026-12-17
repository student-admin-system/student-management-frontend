'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { Level } from '@/lib/types';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import { ArrowRight, UserPlus, AlertTriangle, RotateCcw, BookOpen, Layers, Check } from 'lucide-react';

function getCairoToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());
}

export default function NewStudentPage() {
  useProtected();
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [enrollmentDate, setEnrollmentDate] = useState(getCairoToday());
  const [levelId, setLevelId] = useState('');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [studentPhone, setStudentPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [school, setSchool] = useState('');
  const [notes, setNotes] = useState('');

  const [levels, setLevels] = useState<Level[]>([]);
  const [isLoadingLevels, setIsLoadingLevels] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const registrationInFlight = useRef(false);
  const [error, setError] = useState<string | null>(null);

  // Warnings / modals for FR-STU-02 and FR-STU-05
  const [showNoPhoneWarning, setShowNoPhoneWarning] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<string[] | null>(null);

  useEffect(() => {
    async function loadLevels() {
      try {
        setIsLoadingLevels(true);
        // Levels are shared stages; each carries the subjects it offers.
        const data = await api.get<Level[]>('/subjects/levels');
        setLevels((data || []).filter((level) => level.isActive));
      } catch {
        setError('مش قادرين نحمّل المستويات دلوقتي. جرّب تاني.');
      } finally {
        setIsLoadingLevels(false);
      }
    }
    loadLevels();
  }, []);

  const selectedLevel = useMemo(
    () => levels.find((level) => level.id === levelId) || null,
    [levels, levelId]
  );

  // Subjects offered by the selected shared level.
  const availableSubjects = useMemo(() => {
    if (!selectedLevel?.subjects) return [];
    return selectedLevel.subjects.filter((subject) => subject.isActive && subject.isOffered);
  }, [selectedLevel]);

  const handleLevelChange = (value: string) => {
    setLevelId(value);
    setSelectedSubjectIds([]);
    setError(null);
  };

  const toggleSubject = (subjectId: string) => {
    setSelectedSubjectIds((current) =>
      current.includes(subjectId)
        ? current.filter((id) => id !== subjectId)
        : [...current, subjectId]
    );
    setError(null);
  };

  const resetForm = () => {
    setFullName('');
    setLevelId('');
    setSelectedSubjectIds([]);
    setStudentPhone('');
    setGuardianName('');
    setGuardianPhone('');
    setSchool('');
    setNotes('');
    setEnrollmentDate(getCairoToday());
    setError(null);
    setDuplicateWarning(null);
    setShowNoPhoneWarning(false);
  };

  const executeRegistration = async (ignoreDuplicates = false) => {
    if (registrationInFlight.current) return;
    registrationInFlight.current = true;
    try {
      setIsSubmitting(true);
      setError(null);
      setDuplicateWarning(null);

      const payload = {
        fullName: fullName.trim(),
        enrollmentDate,
        levelId,
        subjectIds: selectedSubjectIds,
        studentPhone: studentPhone.trim() || undefined,
        guardianName: guardianName.trim() || undefined,
        guardianPhone: guardianPhone.trim() || undefined,
        school: school.trim() || undefined,
        notes: notes.trim() || undefined,
        ignoreDuplicates,
      };

      const result = await api.post<any>('/students', payload);
      resetForm();
      router.push(`/students/${result.id || result.student?.id}?created=true`);
    } catch (err: any) {
      if (err.data?.duplicates && err.data?.duplicates.length > 0) {
        setDuplicateWarning(err.data.duplicates);
      } else {
        setError(getArabicErrorMessage(err, 'حصلت مشكلة وإحنا بنسجّل الطالب. جرّب تاني.'));
      }
    } finally {
      registrationInFlight.current = false;
      setIsSubmitting(false);
      setShowNoPhoneWarning(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      setError('اكتب اسم الطالب كامل.');
      return;
    }
    if (!levelId) {
      setError('اختار المستوى الدراسي.');
      return;
    }
    if (selectedSubjectIds.length === 0) {
      setError('اختار مادة واحدة على الأقل من مواد المستوى ده.');
      return;
    }
    if (!enrollmentDate) {
      setError('اختار تاريخ بداية الطالب.');
      return;
    }

    // FR-STU-02: If both phone numbers are empty, warn before saving
    if (!studentPhone.trim() && !guardianPhone.trim()) {
      setShowNoPhoneWarning(true);
      return;
    }

    await executeRegistration();
  };

  return (
    <div className="w-full max-w-3xl mx-auto min-w-0 space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/students"
            aria-label="ارجع لقائمة الطلاب"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 transition-colors hover:bg-gray-100 active:bg-gray-200"
          >
            <ArrowRight className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">سجّل طالب جديد</h1>
            <p className="text-sm text-gray-500 mt-0.5">
              اختار المستوى والمواد اللي بيدرسها الطالب.
            </p>
          </div>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {/* Duplicate warning (FR-STU-05) */}
      {duplicateWarning && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-amber-900">فيه طالب تاني باسمه قريب</h3>
              <p className="text-sm text-amber-700 mt-1">
                راجع الأسماء دي قبل ما تكمل:
              </p>
              <ul className="list-disc list-inside text-sm text-amber-800 font-semibold mt-2">
                {duplicateWarning.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
              <p className="text-xs text-amber-600 mt-3">
                لو الطالب مختلف، كمّل التسجيل.
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setDuplicateWarning(null)}
              className="min-h-11 px-4 bg-white border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50"
            >
              إلغاء والتحقق
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => executeRegistration(true)}
              className="min-h-11 px-5 bg-amber-600 text-white rounded-xl text-sm font-bold hover:bg-amber-700 disabled:opacity-50"
            >
              متابعة التسجيل على أي حال
            </button>
          </div>
        </div>
      )}

      {/* No phone warning modal (FR-STU-02) */}
      <ConfirmModal
        isOpen={showNoPhoneWarning}
        title="مفيش رقم موبايل"
        message="ماكتبتش رقم موبايل للطالب ولا لولي الأمر. تحب تحفظ البيانات من غير رقم؟ تقدر تضيفه بعدين."
        confirmText="حفظ بدون هاتف"
        cancelText="الرجوع لإدخال هاتف"
        isDanger={false}
        isLoading={isSubmitting}
        onConfirm={() => executeRegistration()}
        onCancel={() => setShowNoPhoneWarning(false)}
      />

      {/* Registration Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
        <div className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2">
          {/* Full Name */}
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              اسم الطالب رباعي <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="مثال: أحمد محمد علي"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            />
          </div>

          {/* Level (shared stage) */}
          <div className="min-w-0 md:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>المستوى الدراسي</span>
              </span>{' '}
              <span className="text-red-500">*</span>
            </label>
            {isLoadingLevels ? (
              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3" role="status" aria-label="بنحمّل المستويات...">
                <span className="sr-only">بنحمّل المستويات...</span>
                <SkeletonBlock className="h-3 w-20" />
                <SkeletonBlock className="h-11 w-full" />
              </div>
            ) : levels.length === 0 ? (
              <div className="text-xs text-red-600 p-2">
                مفيش مستويات متسجلة لسه. ضيف مستوى ومواده من صفحة المواد الأول.
              </div>
            ) : (
              <select
                required
                value={levelId}
                onChange={(e) => handleLevelChange(e.target.value)}
                className="w-full max-w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
              >
                <option value="">اختار المستوى</option>
                {levels.map((level) => (
                  <option key={level.id} value={level.id}>
                    {level.name}
                  </option>
                ))}
              </select>
            )}
            <p className="text-xs text-gray-500 mt-1">
              الطالب ينتمي لمستوى واحد فقط، ويمكنه دراسة عدة مواد داخل نفس المستوى.
            </p>
          </div>

          {/* Subjects offered by the selected level (multi-select) */}
          <div className="min-w-0 md:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>المواد الدراسية</span>
              </span>{' '}
              <span className="text-red-500">*</span>
              {selectedSubjectIds.length > 0 && (
                <span className="mr-2 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                  {selectedSubjectIds.length} مادة مختارة
                </span>
              )}
            </label>
            {isLoadingLevels ? (
              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3" role="status" aria-label="بنحمّل المواد...">
                <span className="sr-only">بنحمّل المواد...</span>
                <SkeletonBlock className="h-3 w-16" />
                <SkeletonBlock className="h-11 w-full" />
              </div>
            ) : !levelId ? (
              <div className="px-4 py-3 bg-gray-50 border border-dashed border-gray-200 rounded-xl text-xs text-gray-500">
                اختار المستوى الأول عشان تظهر مواده.
              </div>
            ) : availableSubjects.length === 0 ? (
              <div className="text-xs text-red-600 p-2">
                مفيش مواد للمستوى ده لسه. ضيف المواد من صفحة المواد الأول.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {availableSubjects.map((subject) => {
                  const isSelected = selectedSubjectIds.includes(subject.id);
                  return (
                    <button
                      key={subject.id}
                      type="button"
                      onClick={() => toggleSubject(subject.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right text-sm font-bold transition-all ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-gray-200 bg-gray-50 text-gray-700 hover:bg-white'
                      }`}
                    >
                      <span className="min-w-0 break-words">{subject.name}</span>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          isSelected
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-gray-300 bg-white text-transparent'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Enrollment Date */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              تاريخ الالتحاق <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={enrollmentDate}
              onChange={(e) => setEnrollmentDate(e.target.value)}
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            />
            <p className="text-xs text-gray-500 mt-1">
              طريقة الحساب بتتحدد تلقائيًا لكل مادة في شهر بداية الطالب.
            </p>
          </div>

          {/* Student Phone */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              موبايل الطالب (اختياري)
            </label>
            <input
              type="tel"
              dir="ltr"
              value={studentPhone}
              onChange={(e) => setStudentPhone(e.target.value)}
              placeholder="مثال: 01012345678"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all text-left font-mono"
            />
          </div>

          {/* Guardian Phone */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              موبايل ولي الأمر (اختياري)
            </label>
            <input
              type="tel"
              dir="ltr"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="مثال: 01098765432"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all text-left font-mono"
            />
          </div>

          {/* Guardian Name */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              اسم ولي الأمر (اختياري)
            </label>
            <input
              type="text"
              value={guardianName}
              onChange={(e) => setGuardianName(e.target.value)}
              placeholder="اسم ولي الأمر"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            />
          </div>

          {/* School */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              المدرسة (اختياري)
            </label>
            <input
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              placeholder="اسم المدرسة"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all"
            />
          </div>

          {/* Notes */}
          <div className="md:col-span-2">
            <label className="block text-sm font-bold text-gray-800 mb-1.5">
              ملاحظات إضافية (اختياري)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اكتب ملاحظاتك هنا..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-base focus:bg-white focus:ring-2 focus:ring-blue-600 outline-hidden transition-all resize-none"
            ></textarea>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-100">
          <button
            type="button"
            onClick={resetForm}
            disabled={isSubmitting}
            className="inline-flex min-h-11 items-center justify-center gap-2 px-5 py-3 rounded-xl border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 text-sm transition-colors disabled:opacity-50"
          >
            <RotateCcw className="w-4 h-4" />
            <span>امسح البيانات</span>
          </button>
          <Link
            href="/students"
            className="inline-flex min-h-11 items-center justify-center px-6 py-3 rounded-xl border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 text-sm transition-colors text-center"
          >
            إلغاء
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex min-h-11 items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-bold px-8 py-3 rounded-xl shadow-md shadow-blue-500/20 transition-colors text-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                <span>بنحفظ البيانات...</span>
              </>
            ) : (
              <>
                <UserPlus className="w-5 h-5" />
                <span>احفظ بيانات الطالب</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

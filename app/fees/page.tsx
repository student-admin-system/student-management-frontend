'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { Level, Fee } from '@/lib/types';
import { formatEGP } from '@/lib/format';
import { Alert } from '@/components/Alert';
import {
  DollarSign,
  Layers,
  BookOpen,
  Calendar,
  History,
  CheckCircle,
} from 'lucide-react';

function getCurrentCairoMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date());
}

export default function FeesPage() {
  useProtected(true); // Admin only

  const [levels, setLevels] = useState<Level[]>([]);
  const [selectedLevelId, setSelectedLevelId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [fees, setFees] = useState<Fee[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Set/Edit Fee Form
  const [month, setMonth] = useState(getCurrentCairoMonth);
  const [subscriptionFee, setSubscriptionFee] = useState<string>('');
  const [perLessonFee, setPerLessonFee] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);

  const selectedLevel = useMemo(
    () => levels.find((level) => level.id === selectedLevelId),
    [levels, selectedLevelId]
  );

  // Subjects offered by the selected shared level.
  const offeredSubjects = useMemo(() => {
    return (selectedLevel?.subjects || []).filter(
      (subject) => subject.isOffered && subject.isActive
    );
  }, [selectedLevel]);

  // Load levels
  useEffect(() => {
    async function init() {
      try {
        const data = await api.get<Level[]>('/subjects/levels');
        const list = data || [];
        setLevels(list);
        if (list.length > 0) {
          setSelectedLevelId(list[0].id);
          const firstOffer = (list[0].subjects || []).find(
            (subject) => subject.isOffered && subject.isActive
          );
          setSelectedSubjectId(firstOffer?.id || '');
        }
      } catch {
        setError('تعذر تحميل بيانات المستويات');
      }
    }
    init();
  }, []);

  const handleLevelChange = (levelId: string) => {
    setSelectedLevelId(levelId);
    const level = levels.find((item) => item.id === levelId);
    const firstOffer = (level?.subjects || []).find(
      (subject) => subject.isOffered && subject.isActive
    );
    setSelectedSubjectId(firstOffer?.id || '');
    setSubscriptionFee('');
    setPerLessonFee('');
  };

  // Load all fees of the selected level (history across its subjects).
  const fetchFees = useCallback(async () => {
    if (!selectedLevelId) return;
    try {
      const data = await api.get<Fee[]>(`/fees?levelId=${selectedLevelId}`);
      setFees(data || []);
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل بيانات المصروفات'));
    }
  }, [selectedLevelId]);

  useEffect(() => {
    fetchFees();
  }, [fetchFees]);

  // Fill the form from the selected subject's fee for the chosen month.
  useEffect(() => {
    if (!selectedSubjectId || !month) {
      setSubscriptionFee('');
      setPerLessonFee('');
      return;
    }
    const subjectFees = fees.filter((fee) => fee.subjectId === selectedSubjectId);
    const currentMonthFee = subjectFees.find((fee) => fee.month === month);
    const suggestion = currentMonthFee || subjectFees[0];
    if (suggestion) {
      setSubscriptionFee(suggestion.subscriptionFee.toString());
      setPerLessonFee(suggestion.perLessonFee.toString());
    } else {
      setSubscriptionFee('');
      setPerLessonFee('');
    }
  }, [fees, selectedSubjectId, month]);

  // Submit / Upsert Fee (BR-17.3, BR-17.4)
  const handleSubmitFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLevelId || !selectedSubjectId || !month) {
      setError('يرجى اختيار المستوى والمادة والشهر أولاً');
      return;
    }

    const subNum = parseFloat(subscriptionFee);
    const lessonNum = parseFloat(perLessonFee);

    if (isNaN(subNum) || subNum < 0 || isNaN(lessonNum) || lessonNum < 0) {
      setError('يرجى إدخال قيم صحيحة للمصروفات (0 أو أكثر)');
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      await api.post('/fees', {
        levelId: selectedLevelId,
        subjectId: selectedSubjectId,
        month,
        subscriptionFee: subNum,
        perLessonFee: lessonNum,
      });

      setSuccess(`تم حفظ وتحديد مصروفات مادة (${subjectNameOf(selectedSubjectId)}) لشهر ${month} بنجاح`);
      fetchFees();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر حفظ المصروفات'));
    } finally {
      setIsSaving(false);
    }
  };

  function subjectNameOf(subjectId: string) {
    return (
      offeredSubjects.find((subject) => subject.id === subjectId)?.name ||
      fees.find((fee) => fee.subjectId === subjectId)?.subject?.name ||
      ''
    );
  }

  return (
    <div className="min-w-0 space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">إدارة المصروفات والرسوم</h1>
        <p className="text-sm text-gray-500 mt-1">
          تحديد قيمة الاشتراك الشهري ورسم الحصة المنفردة لكل مادة داخل المستوى الدراسي
        </p>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Level & Subject Selector */}
      <div className="grid min-w-0 grid-cols-2 gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-xs sm:p-4">
        <label className="min-w-0 text-xs font-bold text-gray-800">
          <span className="mb-1 flex items-center gap-1.5">
            <Layers className="h-4 w-4 shrink-0 text-blue-600" />
            المستوى
          </span>
          <select
            value={selectedLevelId}
            onChange={(e) => handleLevelChange(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-2 text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600 sm:px-3"
          >
            {levels.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                {lvl.name}
              </option>
            ))}
          </select>
        </label>

        <label className="min-w-0 text-xs font-bold text-gray-800">
          <span className="mb-1 flex items-center gap-1.5">
            <BookOpen className="h-4 w-4 shrink-0 text-purple-600" />
            المادة
          </span>
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            disabled={offeredSubjects.length === 0}
            className="min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-2 text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600 disabled:opacity-60 sm:px-3"
          >
            {offeredSubjects.length === 0 ? (
              <option value="">لا توجد مواد في هذا المستوى</option>
            ) : (
              offeredSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))
            )}
          </select>
        </label>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Set / Update Fee Card */}
        <div className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-6">
          <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
            <DollarSign className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-bold text-gray-900">
              تحديد مصروفات شهر جديد / تحديث المصروفات
            </h2>
            {selectedSubjectId && (
              <span className="rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-700">
                {subjectNameOf(selectedSubjectId)}
              </span>
            )}
          </div>

          <form onSubmit={handleSubmitFee} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>شهر التطبيق</span>
              </label>
              <input
                type="month"
                required
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                lang="ar"
                dir="ltr"
                className="min-h-11 w-full min-w-0 max-w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-left font-mono text-sm font-semibold outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
              />
              <p className="text-xs text-gray-400 mt-1">
                التعديل يبدأ من أول الشهر، ومش ممكن تغييره لو فيه رسوم مسجلة عليه.
              </p>
            </div>

            <div className="grid min-w-0 grid-cols-2 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  رسوم الاشتراك الشهري (ج.م)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={subscriptionFee}
                  onChange={(e) => setSubscriptionFee(e.target.value)}
                  placeholder="0.00"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-2 text-sm font-bold text-gray-900 outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600 font-mono sm:px-3"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  رسم الحصة المنفردة (ج.م)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={perLessonFee}
                  onChange={(e) => setPerLessonFee(e.target.value)}
                  placeholder="0.00"
                  className="min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-2 text-sm font-bold text-gray-900 outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600 font-mono sm:px-3"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSaving || !selectedLevelId || !selectedSubjectId}
                className="min-h-11 w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 rounded-xl text-sm transition-all disabled:opacity-50"
              >
                {isSaving ? (
                  <span>جاري الحفظ...</span>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>حفظ وتثبيت المصروفات لهذا الشهر</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Historical Fees List */}
        <div className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-4 sm:px-6">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <History className="w-5 h-5 text-purple-600" />
              <span>سجل المصروفات المحددة للمستوى</span>
            </h2>
            <span className="text-xs text-gray-500 font-medium">
              {fees.length} تعديل
            </span>
          </div>

          <div className="space-y-2 p-3 md:hidden">
            {fees.length === 0 ? (
              <p className="py-6 text-center text-sm text-gray-400">
                مفيش مصروفات متسجلة للمستوى ده لسه.
              </p>
            ) : (
              fees.map((fee) => (
                <article key={fee.id} className="min-w-0 rounded-xl border border-gray-200 p-3">
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-bold text-gray-900">
                        {fee.subject?.name || subjectNameOf(fee.subjectId) || '-'}
                      </h3>
                      <p dir="ltr" className="mt-1 text-left font-mono text-xs text-gray-500">{fee.month}</p>
                    </div>
                  </div>
                  <dl className="mt-3 grid min-w-0 grid-cols-2 gap-2 border-t border-gray-100 pt-3 text-xs">
                    <div className="min-w-0">
                      <dt className="text-gray-500">اشتراك شهري</dt>
                      <dd className="mt-1 break-words font-mono font-bold text-gray-900">
                        {formatEGP(fee.subscriptionFee)}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-gray-500">رسم الحصة</dt>
                      <dd className="mt-1 break-words font-mono font-bold text-gray-900">
                        {formatEGP(fee.perLessonFee)}
                      </dd>
                    </div>
                  </dl>
                </article>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-right text-sm">
              <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
                <tr>
                  <th className="py-3 px-4">الشهر الساري</th>
                  <th className="py-3 px-4">المادة</th>
                  <th className="py-3 px-4">الاشتراك الشهري</th>
                  <th className="py-3 px-4">رسم الحصة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {fees.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-gray-400">
                      لم يتم تسجيل مصروفات لهذا المستوى بعد
                    </td>
                  </tr>
                ) : (
                  fees.map((fee) => (
                    <tr key={fee.id} className="hover:bg-gray-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-gray-700">
                        {fee.month}
                      </td>
                      <td className="py-3 px-4 text-xs font-bold text-gray-800">
                        {fee.subject?.name || subjectNameOf(fee.subjectId) || '-'}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">
                        {formatEGP(fee.subscriptionFee)}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-gray-900">
                        {formatEGP(fee.perLessonFee)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

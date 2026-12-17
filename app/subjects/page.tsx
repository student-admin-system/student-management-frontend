'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { Subject, Level, LevelOfferedSubject } from '@/lib/types';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import {
  BookOpen,
  Plus,
  Layers,
  Edit,
  Power,
  Trash2,
  Check,
  X,
  Link2,
} from 'lucide-react';

export default function SubjectsPage() {
  useProtected(true); // Admin only

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Add Subject Modal
  const [isAddSubjectOpen, setIsAddSubjectOpen] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [isSavingSubject, setIsSavingSubject] = useState(false);

  // Edit Subject Modal
  const [editSubject, setEditSubject] = useState<Subject | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [isUpdatingSubject, setIsUpdatingSubject] = useState(false);

  // Add Level Modal (shared level with one or more subjects)
  const [isAddLevelOpen, setIsAddLevelOpen] = useState(false);
  const [levelName, setLevelName] = useState('');
  const [levelSubjectIds, setLevelSubjectIds] = useState<string[]>([]);
  const [isSavingLevel, setIsSavingLevel] = useState(false);

  // Edit Level Modal
  const [editLevel, setEditLevel] = useState<Level | null>(null);
  const [editLevelName, setEditLevelName] = useState('');
  const [isUpdatingLevel, setIsUpdatingLevel] = useState(false);

  // Add a subject offering to an existing level
  const [offerSelections, setOfferSelections] = useState<Record<string, string>>({});
  const [busyOfferLevelId, setBusyOfferLevelId] = useState<string | null>(null);

  // Toggle active confirmation
  const [toggleSubject, setToggleSubject] = useState<Subject | null>(null);
  const [toggleLevel, setToggleLevel] = useState<Level | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  // Remove a subject from a level
  const [removeOffer, setRemoveOffer] = useState<{
    levelId: string;
    levelName: string;
    subjectId: string;
    subjectName: string;
  } | null>(null);
  const [isRemovingOffer, setIsRemovingOffer] = useState(false);

  // Permanent Delete Subject Modal (BR-27)
  const [deleteSubject, setDeleteSubject] = useState<Subject | null>(null);
  const [isDeletingSubject, setIsDeletingSubject] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const [subjectList, levelList] = await Promise.all([
        api.get<Subject[]>('/subjects'),
        api.get<Level[]>('/subjects/levels'),
      ]);
      setSubjects(subjectList || []);
      setLevels(levelList || []);
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل المواد والمستويات'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Create Subject
  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectName.trim()) return;
    try {
      setIsSavingSubject(true);
      setError(null);
      await api.post('/subjects', { name: subjectName.trim() });
      setSuccess('تمت إضافة المادة بنجاح');
      setIsAddSubjectOpen(false);
      setSubjectName('');
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إضافة المادة'));
    } finally {
      setIsSavingSubject(false);
    }
  };

  // Update Subject
  const handleUpdateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSubject || !editSubjectName.trim()) return;
    try {
      setIsUpdatingSubject(true);
      setError(null);
      await api.patch(`/subjects/${editSubject.id}`, { name: editSubjectName.trim() });
      setSuccess('تم تحديث اسم المادة بنجاح');
      setEditSubject(null);
      setEditSubjectName('');
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تعديل المادة'));
    } finally {
      setIsUpdatingSubject(false);
    }
  };

  // Toggle Subject Active/Inactive (FR-ACA-01)
  const handleToggleSubjectActive = async () => {
    if (!toggleSubject) return;
    try {
      setIsToggling(true);
      setError(null);
      await api.patch(`/subjects/${toggleSubject.id}`, { isActive: !toggleSubject.isActive });
      setSuccess(toggleSubject.isActive ? 'تم إلغاء تفعيل المادة' : 'تم تفعيل المادة بنجاح');
      setToggleSubject(null);
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تغيير حالة تفعيل المادة'));
    } finally {
      setIsToggling(false);
    }
  };

  const toggleLevelSubjectSelection = (subjectId: string) => {
    setLevelSubjectIds((current) =>
      current.includes(subjectId)
        ? current.filter((id) => id !== subjectId)
        : [...current, subjectId]
    );
  };

  // Create shared Level with one or more offered subjects
  const handleCreateLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!levelName.trim() || levelSubjectIds.length === 0) return;
    try {
      setIsSavingLevel(true);
      setError(null);
      await api.post('/subjects/levels', {
        name: levelName.trim(),
        subjectIds: levelSubjectIds,
      });
      setSuccess('تم حفظ المستوى وربطه بالمواد المختارة');
      setIsAddLevelOpen(false);
      setLevelName('');
      setLevelSubjectIds([]);
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إضافة المستوى'));
    } finally {
      setIsSavingLevel(false);
    }
  };

  // Update Level
  const handleUpdateLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editLevel || !editLevelName.trim()) return;
    try {
      setIsUpdatingLevel(true);
      setError(null);
      await api.patch(`/subjects/levels/${editLevel.id}`, { name: editLevelName.trim() });
      setSuccess('تم تحديث اسم المستوى بنجاح');
      setEditLevel(null);
      setEditLevelName('');
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تعديل المستوى'));
    } finally {
      setIsUpdatingLevel(false);
    }
  };

  // Toggle Level Active/Inactive (FR-ACA-01)
  const handleToggleLevelActive = async () => {
    if (!toggleLevel) return;
    try {
      setIsToggling(true);
      setError(null);
      await api.patch(`/subjects/levels/${toggleLevel.id}`, { isActive: !toggleLevel.isActive });
      setSuccess(toggleLevel.isActive ? 'تم إلغاء تفعيل المستوى' : 'تم تفعيل المستوى بنجاح');
      setToggleLevel(null);
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تغيير حالة تفعيل المستوى'));
    } finally {
      setIsToggling(false);
    }
  };

  // Offer an existing subject in a level
  const handleAddLevelSubject = async (levelId: string) => {
    const subjectId = offerSelections[levelId];
    if (!subjectId) return;
    try {
      setBusyOfferLevelId(levelId);
      setError(null);
      await api.post(`/subjects/levels/${levelId}/subjects`, { subjectId });
      setSuccess('تمت إضافة المادة إلى المستوى بنجاح');
      setOfferSelections((current) => ({ ...current, [levelId]: '' }));
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إضافة المادة إلى المستوى'));
    } finally {
      setBusyOfferLevelId(null);
    }
  };

  // Enable/disable a subject offering inside a level
  const handleToggleLevelSubject = async (
    level: Level,
    subject: LevelOfferedSubject
  ) => {
    try {
      setBusyOfferLevelId(level.id);
      setError(null);
      await api.patch(`/subjects/levels/${level.id}/subjects/${subject.id}`, {
        isActive: !subject.isOffered,
      });
      setSuccess(
        subject.isOffered
          ? `تم تعطيل مادة (${subject.name}) داخل المستوى`
          : `تم تفعيل مادة (${subject.name}) داخل المستوى`
      );
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تغيير حالة المادة داخل المستوى'));
    } finally {
      setBusyOfferLevelId(null);
    }
  };

  // Unlink a subject from a level (only when no enrollment history exists)
  const handleRemoveLevelSubject = async () => {
    if (!removeOffer) return;
    try {
      setIsRemovingOffer(true);
      setError(null);
      await api.delete(`/subjects/levels/${removeOffer.levelId}/subjects/${removeOffer.subjectId}`);
      setSuccess(`تم إزالة مادة (${removeOffer.subjectName}) من المستوى`);
      setRemoveOffer(null);
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إزالة المادة من المستوى'));
    } finally {
      setIsRemovingOffer(false);
    }
  };

  // Permanent Delete Subject (Admin Only - BR-27)
  const handleDeleteSubject = async () => {
    if (!deleteSubject) return;
    try {
      setIsDeletingSubject(true);
      setError(null);
      await api.delete(`/subjects/${deleteSubject.id}`);
      setSuccess(`تم حذف مادة "${deleteSubject.name}" وكافة بياناتها نهائياً`);
      setDeleteSubject(null);
      fetchData();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر حذف المادة نهائياً'));
    } finally {
      setIsDeletingSubject(false);
    }
  };

  const activeSubjects = subjects.filter((subject) => subject.isActive);

  return (
    <div className="min-w-0 space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Title & Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">المواد والمستويات الدراسية</h1>
          <p className="text-sm text-gray-500 mt-1">
            المستويات مشتركة بين المواد: أنشئ المستوى مرة واحدة واربط به المواد التي يقدّمها
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            onClick={() => {
              setSubjectName('');
              setIsAddSubjectOpen(true);
            }}
            className="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-500/20 transition-all hover:bg-blue-700 sm:px-5 sm:text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة مادة جديدة</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLevelName('');
              setLevelSubjectIds([]);
              setIsAddLevelOpen(true);
            }}
            className="inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl bg-purple-600 px-3 py-2.5 text-xs font-bold text-white shadow-md shadow-purple-500/20 transition-all hover:bg-purple-700 sm:px-5 sm:text-sm"
          >
            <Layers className="w-4 h-4" />
            <span>إضافة مستوى جديد</span>
          </button>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {isLoading ? (
        <div className="py-16 text-center text-gray-400">
          <div className="mx-auto mb-2 h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>
          <span>جاري تحميل المواد والمستويات...</span>
        </div>
      ) : (
        <>
          {/* Subjects */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <BookOpen className="h-5 w-5 text-blue-600" />
              <span>المواد الدراسية</span>
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                {subjects.length}
              </span>
            </h2>

            {subjects.length === 0 ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-xs">
                <BookOpen className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                <h3 className="text-base font-bold text-gray-800">لا توجد مواد دراسية مسجلة</h3>
                <p className="mt-1 text-xs text-gray-500">
                  ابدأ بإضافة مادة دراسية ثم اربطها بالمستويات التي تقدّمها
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {subjects.map((subject) => {
                  const offeringCount = subject.levels?.length ?? 0;
                  return (
                    <div
                      key={subject.id}
                      className={`min-w-0 rounded-2xl border bg-white p-4 shadow-xs ${
                        subject.isActive ? 'border-gray-200' : 'border-gray-200 bg-gray-50/60 opacity-80'
                      }`}
                    >
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="break-words text-base font-bold text-gray-900">
                            {subject.name}
                          </h3>
                          <p className="mt-1 text-[11px] font-semibold text-gray-500">
                            مقدّمة في {offeringCount} مستوى
                          </p>
                        </div>
                        {subject.isActive ? (
                          <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-bold text-green-700">
                            نشطة
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600">
                            معطلة
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setEditSubject(subject);
                            setEditSubjectName(subject.name);
                          }}
                          className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-100"
                        >
                          <Edit className="h-3.5 w-3.5" />
                          <span>تعديل</span>
                        </button>
                        <div className="flex min-w-0 items-center gap-1 border-r border-gray-100 pr-2">
                          <button
                            type="button"
                            onClick={() => setToggleSubject(subject)}
                            className={`inline-flex min-h-10 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold ${
                              subject.isActive
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-green-600 hover:bg-green-50'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                            <span>{subject.isActive ? 'تعطيل' : 'تفعيل'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteSubject(subject)}
                            className="inline-flex min-h-10 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Shared Levels + offered subjects */}
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <Layers className="h-5 w-5 text-purple-600" />
              <span>المستويات الدراسية والمواد المقدّمة</span>
              <span className="rounded-full bg-purple-50 px-2 py-0.5 text-xs font-bold text-purple-700">
                {levels.length}
              </span>
            </h2>

            {levels.length === 0 ? (
              <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-xs">
                <Layers className="mx-auto mb-3 h-10 w-10 text-gray-300" />
                <h3 className="text-base font-bold text-gray-800">لا توجد مستويات دراسية</h3>
                <p className="mt-1 text-xs text-gray-500">
                  أنشئ مستوى دراسياً واربط به المواد التي يقدّمها
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {levels.map((level) => {
                  const offers = level.subjects || [];
                  const offeredSubjectIds = new Set(offers.map((offer) => offer.id));
                  const availableToAdd = activeSubjects.filter(
                    (subject) => !offeredSubjectIds.has(subject.id)
                  );
                  return (
                    <div
                      key={level.id}
                      className={`min-w-0 overflow-hidden rounded-2xl border bg-white shadow-xs ${
                        level.isActive ? 'border-gray-200' : 'border-gray-200 bg-gray-50/50'
                      }`}
                    >
                      <div className="flex flex-col gap-3 border-b border-gray-100 bg-gray-50/60 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-2">
                          <Layers className="h-4 w-4 shrink-0 text-purple-600" />
                          <h3 className="break-words text-base font-bold text-gray-900">
                            {level.name}
                          </h3>
                          {level.isActive ? (
                            <span className="shrink-0 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-bold text-green-700">
                              نشط
                            </span>
                          ) : (
                            <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-600">
                              معطّل
                            </span>
                          )}
                          <span className="shrink-0 text-[11px] font-semibold text-gray-500">
                            {offers.length} مادة
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditLevel(level);
                              setEditLevelName(level.name);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-100"
                          >
                            <Edit className="h-3.5 w-3.5" />
                            <span>تعديل الاسم</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setToggleLevel(level)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold ${
                              level.isActive
                                ? 'text-amber-600 hover:bg-amber-50'
                                : 'text-green-600 hover:bg-green-50'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                            <span>{level.isActive ? 'تعطيل' : 'تفعيل'}</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-3 p-4">
                        {offers.length === 0 ? (
                          <p className="py-2 text-center text-xs text-gray-400">
                            لا توجد مواد مرتبطة بهذا المستوى بعد
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            {offers.map((offer) => (
                              <span
                                key={offer.levelSubjectId}
                                className={`inline-flex max-w-full items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold ${
                                  offer.isOffered && offer.isActive
                                    ? 'border-blue-200 bg-blue-50 text-blue-800'
                                    : 'border-gray-200 bg-gray-100 text-gray-500'
                                }`}
                              >
                                <span className="min-w-0 break-words">{offer.name}</span>
                                {!offer.isOffered && (
                                  <span className="text-[10px] font-semibold text-gray-400">
                                    (معطاة)
                                  </span>
                                )}
                                <button
                                  type="button"
                                  disabled={busyOfferLevelId === level.id}
                                  onClick={() => handleToggleLevelSubject(level, offer)}
                                  className="ms-1 rounded-md p-1 hover:bg-white/70 disabled:opacity-40"
                                  title={offer.isOffered ? 'تعطيل المادة داخل المستوى' : 'تفعيل المادة داخل المستوى'}
                                >
                                  {offer.isOffered ? (
                                    <Check className="h-3 w-3" />
                                  ) : (
                                    <X className="h-3 w-3" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={busyOfferLevelId === level.id}
                                  onClick={() =>
                                    setRemoveOffer({
                                      levelId: level.id,
                                      levelName: level.name,
                                      subjectId: offer.id,
                                      subjectName: offer.name,
                                    })
                                  }
                                  className="rounded-md p-1 text-rose-600 hover:bg-white/70 disabled:opacity-40"
                                  title="إزالة المادة من المستوى"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}

                        {availableToAdd.length > 0 ? (
                          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-3 sm:flex-row sm:items-center">
                            <label className="flex shrink-0 items-center gap-1.5 text-xs font-bold text-gray-600">
                              <Link2 className="h-3.5 w-3.5 text-purple-600" />
                              <span>ربط مادة أخرى:</span>
                            </label>
                            <select
                              value={offerSelections[level.id] || ''}
                              onChange={(event) =>
                                setOfferSelections((current) => ({
                                  ...current,
                                  [level.id]: event.target.value,
                                }))
                              }
                              className="min-h-10 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold"
                            >
                              <option value="">اختر المادة</option>
                              {availableToAdd.map((subject) => (
                                <option key={subject.id} value={subject.id}>
                                  {subject.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleAddLevelSubject(level.id)}
                              disabled={!offerSelections[level.id] || busyOfferLevelId === level.id}
                              className="min-h-10 shrink-0 rounded-xl bg-purple-600 px-4 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50"
                            >
                              {busyOfferLevelId === level.id ? 'جاري الربط...' : 'ربط المادة'}
                            </button>
                          </div>
                        ) : (
                          <p className="text-[11px] font-semibold text-gray-400">
                            جميع المواد النشطة مرتبطة بهذا المستوى بالفعل
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Add Subject Modal */}
      {isAddSubjectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-bold text-gray-900">إضافة مادة دراسية جديدة</h3>
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">اسم المادة</label>
                <input
                  type="text"
                  required
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="مثال: الرياضيات، الفيزياء..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddSubjectOpen(false)}
                  className="rounded-xl border px-4 py-2 text-xs text-gray-600 hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSavingSubject}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {isSavingSubject ? 'جاري الحفظ...' : 'حفظ المادة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {editSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-bold text-gray-900">تعديل اسم المادة</h3>
            <form onSubmit={handleUpdateSubject} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">اسم المادة</label>
                <input
                  type="text"
                  required
                  value={editSubjectName}
                  onChange={(e) => setEditSubjectName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditSubject(null);
                    setEditSubjectName('');
                  }}
                  className="rounded-xl border px-4 py-2 text-xs text-gray-600 hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingSubject}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {isUpdatingSubject ? 'جاري الحفظ...' : 'تحديث الاسم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Level Modal */}
      {isAddLevelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <h3 className="mb-1 text-lg font-bold text-gray-900">إضافة مستوى دراسي جديد</h3>
            <p className="mb-4 text-xs text-gray-500">
              المستوى مشترك: اختر المواد التي يقدّمها هذا المستوى. إن كان الاسم موجوداً سيتم ربط
              المواد به.
            </p>
            <form onSubmit={handleCreateLevel} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">اسم المستوى</label>
                <input
                  type="text"
                  required
                  value={levelName}
                  onChange={(e) => setLevelName(e.target.value)}
                  placeholder="مثال: الصف الأول الثانوي"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">
                  المواد المقدّمة في المستوى
                </label>
                {activeSubjects.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-3 text-xs text-amber-700">
                    لا توجد مواد نشطة. أضف مادة أولاً ثم ارجع لإنشاء المستوى.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeSubjects.map((subject) => {
                      const isSelected = levelSubjectIds.includes(subject.id);
                      return (
                        <button
                          key={subject.id}
                          type="button"
                          onClick={() => toggleLevelSubjectSelection(subject.id)}
                          aria-pressed={isSelected}
                          className={`flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-xs font-bold ${
                            isSelected
                              ? 'border-blue-600 bg-blue-50 text-blue-800'
                              : 'border-gray-200 bg-gray-50 text-gray-700'
                          }`}
                        >
                          <span className="min-w-0 break-words">{subject.name}</span>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              isSelected
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-gray-300 bg-white text-transparent'
                            }`}
                          >
                            <Check className="h-3 w-3" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddLevelOpen(false);
                    setLevelName('');
                    setLevelSubjectIds([]);
                  }}
                  className="rounded-xl border px-4 py-2 text-xs text-gray-600 hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSavingLevel || levelSubjectIds.length === 0}
                  className="rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  {isSavingLevel ? 'جاري الحفظ...' : 'حفظ المستوى'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Level Modal */}
      {editLevel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-2xl">
            <h3 className="mb-4 text-lg font-bold text-gray-900">تعديل اسم المستوى</h3>
            <form onSubmit={handleUpdateLevel} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold text-gray-700">اسم المستوى</label>
                <input
                  type="text"
                  required
                  value={editLevelName}
                  onChange={(e) => setEditLevelName(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm outline-hidden focus:bg-white focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditLevel(null);
                    setEditLevelName('');
                  }}
                  className="rounded-xl border px-4 py-2 text-xs text-gray-600 hover:bg-gray-50"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingLevel}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {isUpdatingLevel ? 'جاري الحفظ...' : 'تحديث الاسم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toggle Subject Confirm Modal */}
      <ConfirmModal
        isOpen={!!toggleSubject}
        title={toggleSubject?.isActive ? 'تعطيل المادة' : 'إعادة تفعيل المادة'}
        message={
          toggleSubject?.isActive
            ? 'وفقاً للمتطلب (FR-ACA-01)، لا يمكن تعطيل مادة إذا كان بها طلاب نشطون حالياً. هل ترغب في المتابعة؟'
            : 'سيتم إعادة تفعيل هذه المادة وإتاحتها للاستخدام في المستويات.'
        }
        confirmText={toggleSubject?.isActive ? 'تعطيل المادة' : 'تفعيل المادة'}
        isDanger={toggleSubject?.isActive}
        isLoading={isToggling}
        onConfirm={handleToggleSubjectActive}
        onCancel={() => setToggleSubject(null)}
      />

      {/* Toggle Level Confirm Modal */}
      <ConfirmModal
        isOpen={!!toggleLevel}
        title={toggleLevel?.isActive ? 'تعطيل المستوى' : 'إعادة تفعيل المستوى'}
        message={
          toggleLevel?.isActive
            ? 'وفقاً للمتطلب (FR-ACA-01)، لا يمكن تعطيل مستوى إذا كان به طلاب نشطون حالياً. هل ترغب في المتابعة؟'
            : 'سيتم إعادة تفعيل هذا المستوى وإتاحته للاستخدام.'
        }
        confirmText={toggleLevel?.isActive ? 'تعطيل المستوى' : 'تفعيل المستوى'}
        isDanger={toggleLevel?.isActive}
        isLoading={isToggling}
        onConfirm={handleToggleLevelActive}
        onCancel={() => setToggleLevel(null)}
      />

      {/* Remove Subject From Level Confirm Modal */}
      <ConfirmModal
        isOpen={!!removeOffer}
        title={`إزالة مادة (${removeOffer?.subjectName || ''}) من المستوى`}
        message={`سيتم إزالة ربط مادة "${removeOffer?.subjectName || ''}" من مستوى "${removeOffer?.levelName || ''}". لا يمكن الإزالة إذا وُجد سجل تسجيل طلاب لهذه المادة في هذا المستوى؛ في هذه الحالة عطّل المادة بدلاً من إزالتها.`}
        confirmText="تأكيد الإزالة"
        isDanger={true}
        isLoading={isRemovingOffer}
        onConfirm={handleRemoveLevelSubject}
        onCancel={() => setRemoveOffer(null)}
      />

      {/* Permanent Delete Subject Confirm Modal (BR-27) */}
      <ConfirmModal
        isOpen={!!deleteSubject}
        title="حذف نهائي للمادة الدراسية"
        message={`هل أنت متأكد من حذف مادة "${deleteSubject?.name || ''}" وكافة الحصص والرسوم والسجلات المرتبطة بها نهائياً؟ لن يتم حذف المستويات المشتركة نفسها. هذا الإجراء لا يمكن التراجع عنه.`}
        confirmText="نعم، احذف نهائياً"
        cancelText="إلغاء"
        isDanger={true}
        isLoading={isDeletingSubject}
        onConfirm={handleDeleteSubject}
        onCancel={() => setDeleteSubject(null)}
      />
    </div>
  );
}

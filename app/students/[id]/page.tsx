'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { useProtected } from '@/lib/use-protected';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { Student, StudentAttendanceReport, StudentExamResult, Level } from '@/lib/types';
import { formatEGP } from '@/lib/format';
import { Alert } from '@/components/Alert';
import { ConfirmModal } from '@/components/ConfirmModal';
import {
  User,
  BookOpen,
  ArrowRight,
  Calendar,
  FileText,
  CreditCard,
  Edit,
  Trash2,
  AlertTriangle,
  UserX,
  UserCheck,
  Receipt,
  Banknote,
  RotateCcw,
  Sparkles,
} from 'lucide-react';

function getCurrentCairoMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date());
}

function StudentDetailContent() {
  const { user, isAdmin } = useAuth();
  const canManageFinancial = isAdmin || user?.role === 'ASSISTANT';
  useProtected();
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const studentId = params?.id as string;

  const [student, setStudent] = useState<Student | null>(null);
  const [attendanceReport, setAttendanceReport] = useState<StudentAttendanceReport | null>(null);
  const [examMonth, setExamMonth] = useState(() => getCurrentCairoMonth());
  const [examResults, setExamResults] = useState<StudentExamResult[]>([]);
  const [isLoadingExams, setIsLoadingExams] = useState(true);
  const [examError, setExamError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('created') === 'true') {
      setSuccess('تم تسجيل الطالب بنجاح');
    }
  }, [searchParams]);

  // Edit info modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editEnrollmentDate, setEditEnrollmentDate] = useState('');
  const [editStudentPhone, setEditStudentPhone] = useState('');
  const [editGuardianName, setEditGuardianName] = useState('');
  const [editGuardianPhone, setEditGuardianPhone] = useState('');
  const [editSchool, setEditSchool] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Status toggle state
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isSavingStatus, setIsSavingStatus] = useState(false);

  // Delete student modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmationText, setDeleteConfirmationText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Void payment group state
  const [voidPaymentGroupId, setVoidPaymentGroupId] = useState<string | null>(null);
  const [isVoidingPayment, setIsVoidingPayment] = useState(false);

  // Waive charge state
  const [waiveChargeId, setWaiveChargeId] = useState<string | null>(null);
  const [isWaivingCharge, setIsWaivingCharge] = useState(false);

  // Reopen monthly billing state (SRS v2.0 - Admin only)
  const [reopenBilling, setReopenBilling] = useState<{
    month: string;
    subjectId: string;
    subjectName: string;
  } | null>(null);
  const [isReopening, setIsReopening] = useState(false);
  const [billingMethodChange, setBillingMethodChange] = useState<{
    month: string;
    subjectId: string;
    subjectName: string;
    method: 'SUBSCRIPTION' | 'PER_LESSON';
  } | null>(null);
  const [isChangingBillingMethod, setIsChangingBillingMethod] = useState(false);
  const currentCairoMonth = getCurrentCairoMonth();
  const [billingMonth, setBillingMonth] = useState(currentCairoMonth);

  // Subject enrollments management (Admin only)
  const [levels, setLevels] = useState<Level[]>([]);
  const [selectedAddSubjectId, setSelectedAddSubjectId] = useState('');
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [removeSubject, setRemoveSubject] = useState<{ subjectId: string; name: string } | null>(
    null
  );
  const [isRemovingSubject, setIsRemovingSubject] = useState(false);

  const fetchStudent = useCallback(async () => {
    if (!studentId) return;
    try {
      setIsLoading(true);
      setError(null);
      const [data, attRep] = await Promise.all([
        api.get<Student>(`/students/${studentId}`),
        api.get<StudentAttendanceReport>(
          `/attendance/student/${studentId}?pageSize=1`
        ).catch(() => null),
      ]);
      setStudent(data);
      if (attRep) setAttendanceReport(attRep);

      // Populate edit fields
      setEditFullName(data.fullName);
      setEditEnrollmentDate(data.enrollmentDate);
      setEditStudentPhone(data.studentPhone || '');
      setEditGuardianName(data.guardianName || '');
      setEditGuardianPhone(data.guardianPhone || '');
      setEditSchool(data.school || '');
      setEditNotes(data.notes || '');
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر تحميل بيانات الطالب'));
    } finally {
      setIsLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    fetchStudent();
  }, [fetchStudent]);

  // Load shared levels (with offered subjects) for the Add/Remove subject UI.
  useEffect(() => {
    let cancelled = false;
    async function loadLevels() {
      try {
        const data = await api.get<Level[]>('/subjects/levels');
        if (!cancelled) setLevels(data || []);
      } catch {
        // Non-blocking: the profile still renders without the enrollment editor.
      }
    }
    loadLevels();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!studentId) return;
    let cancelled = false;
    async function loadExamResults() {
      try {
        setIsLoadingExams(true);
        setExamError(null);
        const result = await api.get<{ results: StudentExamResult[] }>(
          `/exams/students/${studentId}/results?month=${examMonth}`
        );
        if (!cancelled) setExamResults(result.results);
      } catch (err) {
        if (!cancelled) {
          setExamError(getArabicErrorMessage(err, 'تعذر تحميل امتحانات ودرجات الطالب'));
        }
      } finally {
        if (!cancelled) setIsLoadingExams(false);
      }
    }
    loadExamResults();
    return () => {
      cancelled = true;
    };
  }, [studentId, examMonth]);

  // Handle Edit Info Save
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingEdit(true);
      setError(null);
      await api.patch(`/students/${studentId}`, {
        fullName: editFullName.trim(),
        enrollmentDate: editEnrollmentDate,
        studentPhone: editStudentPhone.trim() || null,
        guardianName: editGuardianName.trim() || null,
        guardianPhone: editGuardianPhone.trim() || null,
        school: editSchool.trim() || null,
        notes: editNotes.trim() || null,
      });
      setSuccess('تم تحديث بيانات الطالب بنجاح');
      setIsEditOpen(false);
      fetchStudent();
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر تحديث بيانات الطالب'));
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Handle Toggle Status (BR-15)
  const handleToggleStatus = async () => {
    if (!student) return;
    try {
      setIsSavingStatus(true);
      setError(null);
      const nextStatus = student.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      await api.patch(`/students/${studentId}/status`, {
        status: nextStatus,
      });
      setSuccess(
        nextStatus === 'ACTIVE'
          ? 'تم تفعيل الطالب وتطبيق نظام المحاسبة التلقائي'
          : 'تم تعطيل الطالب بنجاح'
      );
      setIsStatusModalOpen(false);
      fetchStudent();
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر تغيير حالة الطالب'));
    } finally {
      setIsSavingStatus(false);
    }
  };

  // Soft-delete the student while retaining all historical records.
  const handleDeleteStudent = async () => {
    if (!student) return;
    if (deleteConfirmationText.trim() !== student.fullName.trim()) {
      setError('اسم الطالب غير مطابق');
      return;
    }
    try {
      setIsDeleting(true);
      setError(null);
      await api.delete(`/students/${studentId}`);
      router.push('/students');
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر حذف الطالب'));
      setIsDeleting(false);
    }
  };

  // Handle Void Payment Group (BR-07, FR-PAY-06)
  const handleVoidPaymentGroup = async () => {
    if (!voidPaymentGroupId) return;
    try {
      setIsVoidingPayment(true);
      setError(null);
      await api.post(`/payments/groups/${voidPaymentGroupId}/void`);
      setSuccess('تم إلغاء الدفعة وتحديث حالة الرسوم المرتبطة بها');
      setVoidPaymentGroupId(null);
      fetchStudent();
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر إلغاء الدفعة'));
    } finally {
      setIsVoidingPayment(false);
    }
  };

  // Handle Waive Charge (BR-22)
  const handleWaiveCharge = async () => {
    if (!waiveChargeId) return;
    try {
      setIsWaivingCharge(true);
      setError(null);
      await api.post(`/charges/${waiveChargeId}/waive`);
      setSuccess('تم إعفاء الطالب من الرسوم المحددة بنجاح');
      setWaiveChargeId(null);
      fetchStudent();
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر إعفاء الرسوم'));
    } finally {
      setIsWaivingCharge(false);
    }
  };

  // Handle Reopen Monthly Billing State (SRS v2.0, PERM-11) — per subject
  const handleReopenMonth = async () => {
    if (!reopenBilling || !studentId) return;
    try {
      setIsReopening(true);
      setError(null);
      await api.post('/billing/reopen', {
        studentId,
        month: reopenBilling.month,
        subjectId: reopenBilling.subjectId,
      });
      setSuccess(
        `تم إعادة ضبط طريقة الدفع لمادة (${reopenBilling.subjectName}) لشهر (${reopenBilling.month}) بنجاح`
      );
      setReopenBilling(null);
      fetchStudent();
    } catch (err: any) {
      setError(getArabicErrorMessage(err, 'تعذر إعادة ضبط طريقة الدفع'));
    } finally {
      setIsReopening(false);
    }
  };

  const handleChangeBillingMethod = async () => {
    if (!billingMethodChange || !studentId) return;
    try {
      setIsChangingBillingMethod(true);
      setError(null);
      await api.patch('/billing/method', {
        studentId,
        subjectId: billingMethodChange.subjectId,
        method: billingMethodChange.method,
      });
      setSuccess(
        billingMethodChange.method === 'SUBSCRIPTION'
          ? `تم تغيير طريقة المحاسبة لمادة (${billingMethodChange.subjectName}) إلى اشتراك شهري آجل لهذا الشهر`
          : `تم تغيير طريقة المحاسبة لمادة (${billingMethodChange.subjectName}) إلى نظام الحصة لهذا الشهر`
      );
      setBillingMethodChange(null);
      fetchStudent();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر تغيير طريقة المحاسبة الشهرية'));
    } finally {
      setIsChangingBillingMethod(false);
    }
  };

  // Add a subject to the student's current level for the current month.
  const handleAddSubject = async () => {
    if (!studentId || !selectedAddSubjectId) return;
    try {
      setIsAddingSubject(true);
      setError(null);
      await api.post(`/students/${studentId}/subjects`, { subjectId: selectedAddSubjectId });
      setSuccess('تمت إضافة المادة الدراسية للطالب بنجاح');
      setSelectedAddSubjectId('');
      fetchStudent();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إضافة المادة الدراسية'));
    } finally {
      setIsAddingSubject(false);
    }
  };

  // Remove a subject enrollment from the current month (history is kept).
  const handleRemoveSubject = async () => {
    if (!studentId || !removeSubject) return;
    try {
      setIsRemovingSubject(true);
      setError(null);
      await api.delete(`/students/${studentId}/subjects/${removeSubject.subjectId}`);
      setSuccess(`تم إلغاء تسجيل مادة (${removeSubject.name}) لهذا الشهر`);
      setRemoveSubject(null);
      fetchStudent();
    } catch (err) {
      setError(getArabicErrorMessage(err, 'تعذر إلغاء تسجيل المادة'));
    } finally {
      setIsRemovingSubject(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-16 space-y-4">
        <p className="text-gray-500">لم يتم العثور على بيانات هذا الطالب</p>
        <Link href="/students" className="text-blue-600 font-bold hover:underline">
          العودة لسجل الطلاب
        </Link>
      </div>
    );
  }

  const canEditEnrollment =
    (!student.attendances || student.attendances.filter((a) => !a.isVoided).length === 0) &&
    (!student.charges || student.charges.filter((c) => c.status !== 'VOIDED').length === 0);
  const allCharges = student.charges || [];
  const activeCharges = allCharges.filter((charge) => charge.status !== 'VOIDED');
  const voidedCharges = allCharges.filter((charge) => charge.status === 'VOIDED');
  const billingStates = student.billingStates || [];
  const monthlyBillingStates = billingStates.filter((state) => state.month === billingMonth);
  const currentSubjects = student.currentSubjects || [];
  const enrolledSubjectIds = new Set(currentSubjects.map((subject) => subject.subjectId));
  const studentLevelId = student.levelId || student.currentLevel?.id || null;
  const studentLevel = levels.find((level) => level.id === studentLevelId) || null;
  const addableSubjects = (studentLevel?.subjects || []).filter(
    (subject) => subject.isOffered && subject.isActive && !enrolledSubjectIds.has(subject.id)
  );
  const paymentGroups = student.paymentGroups || [];
  const activePaymentGroups = paymentGroups.filter((group) => !group.isVoided);
  const voidedPaymentGroups = paymentGroups.filter((group) => group.isVoided);
  const monthlyAttendanceSummary = {
    totalAttended: attendanceReport?.summary.totalAttended ?? 0,
    totalAbsent: attendanceReport?.summary.totalAbsent ?? 0,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 overflow-x-hidden">
      {/* Top Breadcrumb & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/students"
            className="p-2 bg-white hover:bg-gray-100 rounded-xl border border-gray-200 text-gray-600 transition-colors cursor-pointer shrink-0"
          >
            <ArrowRight className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-gray-500 text-sm">#{student.studentNumber}</span>
              <h1 className="text-2xl font-extrabold text-gray-900 break-words">{student.fullName}</h1>
              {student.status === 'ACTIVE' ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700">
                  نشط
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-600">
                  غير نشط
                </span>
              )}
              {student.deletedAt && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                  محذوف من السجل النشط
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              تاريخ الالتحاق: <span className="font-semibold text-gray-700">{student.enrollmentDate}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <Link
            href={`/reports/statement?studentId=${student.id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-bold text-xs transition-colors shadow-xs cursor-pointer"
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>كشف حساب الطالب</span>
          </Link>

          {!student.deletedAt && (
            <Link
              href={`/payments?studentId=${student.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs transition-colors shadow-xs cursor-pointer"
            >
              <CreditCard className="w-4 h-4" />
              <span>تسجيل مدفوعات</span>
            </Link>
          )}

          {isAdmin && !student.deletedAt && (
            <>
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition-colors cursor-pointer"
              >
                <Edit className="w-4 h-4" />
                <span>تعديل البيانات</span>
              </button>

              <button
                type="button"
                onClick={() => setIsStatusModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-xs transition-colors border cursor-pointer ${
                  student.status === 'ACTIVE'
                    ? 'border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800'
                    : 'border-green-200 bg-green-50 hover:bg-green-100 text-green-800'
                }`}
              >
                {student.status === 'ACTIVE' ? (
                  <>
                    <UserX className="w-4 h-4" />
                    <span>تعطيل (غير نشط)</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>تفعيل الطالب</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmationText('');
                  setIsDeleteModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold text-xs transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف من السجل النشط</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {success && <Alert type="success" message={success} onClose={() => setSuccess(null)} />}

      {/* Financial Summary KPIs (formatEGP) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-xs text-gray-500 font-medium">إجمالي المبالغ المفروضة</span>
          <div className="mt-2 text-2xl font-extrabold text-gray-900 font-mono">
            {formatEGP(student.totalCharged ?? 0)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-xs text-gray-500 font-medium">إجمالي المدفوعات المسددة</span>
          <div className="mt-2 text-2xl font-extrabold text-emerald-600 font-mono">
            {formatEGP(student.totalPaid ?? 0)}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
          <span className="text-xs text-gray-500 font-medium">الرصيد المستحق (الديون)</span>
          <div className="mt-2 text-2xl font-extrabold text-rose-600 font-mono">
            {formatEGP(student.outstandingBalance ?? 0)}
          </div>
        </div>
      </div>

      {/* Student Profile Info Grid */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-6">
        <h3 className="font-bold text-gray-900 text-base mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-600" />
          <span>المعلومات الشخصية والأكاديمية</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
          <div>
            <span className="text-xs text-gray-400 block mb-1">المستوى الحالي:</span>
            <span className="font-bold text-gray-900">
              {student.currentLevel?.name || student.combination || '-'}
            </span>
          </div>

          <div>
            <span className="text-xs text-gray-400 block mb-1">هاتف الطالب:</span>
            <span className="font-semibold text-gray-700 font-mono">
              {student.studentPhone || 'غير مسجل'}
            </span>
          </div>

          <div>
            <span className="text-xs text-gray-400 block mb-1">اسم ولي الأمر:</span>
            <span className="font-semibold text-gray-700">
              {student.guardianName || 'غير مسجل'}
            </span>
          </div>

          <div>
            <span className="text-xs text-gray-400 block mb-1">هاتف ولي الأمر:</span>
            <span className="font-semibold text-gray-700 font-mono">
              {student.guardianPhone || 'غير مسجل'}
            </span>
          </div>

          <div>
            <span className="text-xs text-gray-400 block mb-1">المدرسة:</span>
            <span className="font-semibold text-gray-700">{student.school || 'غير مسجلة'}</span>
          </div>

          <div className="sm:col-span-3">
            <span className="text-xs text-gray-400 block mb-1">ملاحظات:</span>
            <span className="text-gray-600">{student.notes || 'لا توجد ملاحظات'}</span>
          </div>
        </div>
      </div>

      {/* Subjects within the student's single level (multi-subject enrollment) */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-blue-600" />
            <span>المواد الدراسية المسجلة</span>
          </h3>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-blue-50 px-2.5 py-1 font-bold text-blue-700">
              المستوى: {student.currentLevel?.name || student.levelName || '-'}
            </span>
            <span className="text-gray-500">{currentSubjects.length} مادة</span>
          </div>
        </div>

        {currentSubjects.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400">
            لا توجد مواد مسجلة للطالب في الشهر الحالي
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {currentSubjects.map((subject) => (
              <div
                key={subject.enrollmentId}
                className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50/60 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-bold text-gray-900">{subject.name}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-gray-500">
                    رقم الطالب في المادة:{' '}
                    <span className="font-mono text-blue-700">
                      #{subject.subjectStudentNumber}
                    </span>
                  </p>
                </div>
                {isAdmin && !student.deletedAt && (
                  <button
                    type="button"
                    onClick={() =>
                      setRemoveSubject({ subjectId: subject.subjectId, name: subject.name })
                    }
                    className="min-h-9 shrink-0 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                    title="إلغاء تسجيل المادة من الشهر الحالي"
                  >
                    إلغاء
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {isAdmin && !student.deletedAt && (
          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-gray-200 bg-gray-50/50 p-3 sm:flex-row sm:items-center">
            <label className="shrink-0 text-xs font-bold text-gray-600">
              إضافة مادة من مواد نفس المستوى:
            </label>
            <select
              value={selectedAddSubjectId}
              onChange={(event) => setSelectedAddSubjectId(event.target.value)}
              disabled={addableSubjects.length === 0 || isAddingSubject}
              className="min-h-10 w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold disabled:opacity-60"
            >
              <option value="">
                {addableSubjects.length === 0
                  ? 'لا توجد مواد أخرى متاحة في هذا المستوى'
                  : 'اختر المادة'}
              </option>
              {addableSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddSubject}
              disabled={!selectedAddSubjectId || isAddingSubject}
              className="min-h-10 shrink-0 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isAddingSubject ? 'جاري الإضافة...' : 'إضافة المادة'}
            </button>
          </div>
        )}
      </div>

      {/* Monthly Billing States & Reopen Month (SRS v2.0 - Admin Only) */}
      {billingStates.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-gray-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>طريقة المحاسبة الشهرية وحالة القفل</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                <span>الشهر</span>
                <input
                  type="month"
                  value={billingMonth}
                  onChange={(event) => setBillingMonth(event.target.value)}
                  className="min-h-10 rounded-lg border border-gray-200 bg-white px-2 text-xs"
                  aria-label="تصفية طريقة المحاسبة حسب الشهر"
                />
              </label>
              <span className="text-xs text-gray-500">
                {monthlyBillingStates.length} مادة في العرض
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs sm:text-sm">
              <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
                <tr>
                  <th className="py-3 px-2 sm:px-4">الشهر</th>
                  <th className="py-3 px-2 sm:px-4">المادة</th>
                  <th className="py-3 px-2 sm:px-4">طريقة المحاسبة المعتمدة</th>
                  <th className="py-3 px-2 sm:px-4 hidden sm:table-cell">الحالة</th>
                  <th className="py-3 px-2 sm:px-4 hidden lg:table-cell">تاريخ الاعتماد</th>
                  {canManageFinancial && <th className="py-3 px-2 sm:px-4 text-center">إجراءات</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {monthlyBillingStates.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManageFinancial ? 6 : 5}
                      className="px-4 py-8 text-center text-gray-400"
                    >
                      لا توجد طريقة محاسبة مسجلة لشهر {billingMonth}
                    </td>
                  </tr>
                ) : (
                  monthlyBillingStates.map((st) => {
                    const subjectLabel =
                      st.subject?.name ||
                      currentSubjects.find((subject) => subject.subjectId === st.subjectId)?.name ||
                      'المادة';
                    return (
                  <tr key={st.id} className="hover:bg-gray-50/50">
                    <td className="py-3 px-2 sm:px-4 font-mono font-bold text-gray-800">{st.month}</td>
                    <td className="py-3 px-2 sm:px-4 text-xs font-bold text-gray-800">
                      {subjectLabel}
                    </td>
                    <td className="py-3 px-2 sm:px-4">
                      {st.method === 'SUBSCRIPTION' || (st as any).billingMethod === 'SUBSCRIPTION' ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                          اشتراك شهري
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
                          نظام بالحصة
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 sm:px-4 hidden sm:table-cell">
                      {st.isConfirmed ? (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-semibold">
                          مقفل ومؤكد
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-xs font-semibold">
                          معلق / مفتوح
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs text-gray-500 hidden lg:table-cell">
                      {st.confirmedAt?.split('T')[0] || '-'}
                    </td>
                    {canManageFinancial && (
                      <td className="py-3 px-2 sm:px-4 text-center">
                        <div className="flex flex-wrap justify-center gap-1 sm:gap-2">
                          {!student.deletedAt && st.month === currentCairoMonth && (
                            <>
                              <button
                                type="button"
                                disabled={st.method === 'SUBSCRIPTION' || isChangingBillingMethod}
                                onClick={() =>
                                  setBillingMethodChange({
                                    month: st.month,
                                    subjectId: st.subjectId,
                                    subjectName: subjectLabel,
                                    method: 'SUBSCRIPTION',
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:opacity-40"
                              >
                                شهري
                              </button>
                              <button
                                type="button"
                                disabled={st.method === 'PER_LESSON' || isChangingBillingMethod}
                                onClick={() =>
                                  setBillingMethodChange({
                                    month: st.month,
                                    subjectId: st.subjectId,
                                    subjectName: subjectLabel,
                                    method: 'PER_LESSON',
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-purple-50 text-purple-700 hover:bg-purple-100 disabled:opacity-40"
                              >
                                بالحصة
                              </button>
                            </>
                          )}
                          {isAdmin && !student.deletedAt && st.isConfirmed && (
                            <button
                              type="button"
                              onClick={() =>
                                setReopenBilling({
                                  month: st.month,
                                  subjectId: st.subjectId,
                                  subjectName: subjectLabel,
                                })
                              }
                              className="inline-flex items-center gap-1 text-xs text-indigo-700 hover:text-indigo-900 font-bold px-2 sm:px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
                              title="إعادة ضبط طريقة الدفع للمادة وإلغاء الرسوم غير المسددة"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">إعادة ضبط طريقة الدفع (Reopen)</span>
                              <span className="sm:hidden">إعادة الضبط</span>
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Current Cairo month attendance summary */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            <span>ملخص حضور وغياب الشهر الحالي</span>
          </h3>
          <span className="font-mono text-xs font-bold text-gray-500">{currentCairoMonth}</span>
        </div>

        {attendanceReport && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/70 p-4">
              <span className="text-xs font-bold text-emerald-800">عدد الحصص التي حضرها:</span>
              <div className="mt-1 font-mono text-2xl font-black text-emerald-700">
                {monthlyAttendanceSummary.totalAttended}
              </div>
            </div>

            <div className="rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4">
              <span className="text-xs font-bold text-rose-800">عدد الحصص التي غاب عنها:</span>
              <div className="mt-1 font-mono text-2xl font-black text-rose-700">
                {monthlyAttendanceSummary.totalAbsent}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Exams and Grades */}
      <section className="min-w-0 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 font-bold text-gray-900">
            <BookOpen className="h-5 w-5 text-amber-600" />
            <span>الامتحانات والدرجات</span>
          </h3>
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
            <span>الشهر</span>
            <input
              type="month"
              value={examMonth}
              onChange={(event) => setExamMonth(event.target.value)}
              className="min-h-11 rounded-lg border border-gray-200 bg-white px-2 text-xs"
              aria-label="تصفية الامتحانات حسب الشهر"
            />
          </label>
        </div>

        {examError && <Alert type="error" message={examError} onClose={() => setExamError(null)} />}
        {isLoadingExams ? (
          <p className="py-6 text-center text-sm text-gray-500">جاري تحميل الامتحانات والدرجات...</p>
        ) : examResults.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            لا توجد امتحانات لهذا الطالب في شهر {examMonth}
          </p>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2">
            {examResults.map((result) => (
              <article
                key={result.id}
                className="min-w-0 rounded-xl border border-gray-200 p-4"
              >
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="break-words font-bold text-gray-900">{result.title}</h4>
                    <p className="mt-1 break-words text-xs text-gray-500">
                      {result.subject.name} - {result.level.name}
                    </p>
                    <p className="mt-1 font-mono text-xs text-gray-500">{result.date}</p>
                  </div>
                  {result.status === 'ABSENT' || result.score === null ? (
                    <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-800">
                      غائب
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-lg bg-emerald-50 px-3 py-2 font-mono text-sm font-black text-emerald-800">
                      {Number(result.score).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                      {' / '}
                      {Number(result.maxScore).toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Charges & Financial Records */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-gray-600" />
            <span>سجل الرسوم والمطالبات</span>
          </h3>
          <span className="text-xs text-gray-500">
            {activeCharges.length} رسم نشط
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
              <tr>
                <th className="py-3 px-2 sm:px-4">الشهر</th>
                <th className="py-3 px-2 sm:px-4">المادة</th>
                <th className="py-3 px-2 sm:px-4 hidden sm:table-cell">النوع</th>
                <th className="py-3 px-2 sm:px-4">المبلغ</th>
                <th className="py-3 px-2 sm:px-4 hidden lg:table-cell">المصدر</th>
                <th className="py-3 px-2 sm:px-4">الحالة</th>
                {canManageFinancial && <th className="py-3 px-2 sm:px-4 text-center">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {activeCharges.length === 0 ? (
                <tr>
                  <td colSpan={canManageFinancial ? 7 : 6} className="py-8 text-center text-gray-400">
                    لا توجد رسوم نشطة لهذا الطالب
                  </td>
                </tr>
              ) : (
                activeCharges.map((charge) => (
                  <tr key={charge.id} className="hover:bg-gray-50/50">
                    <td className="py-3 px-2 sm:px-4 font-mono font-semibold text-gray-700">
                      {charge.month}
                      <span className="block sm:hidden text-[10px] font-sans font-medium text-gray-500">
                        {charge.type === 'SUBSCRIPTION' ? 'اشتراك' : 'حصة'}
                      </span>
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs font-bold text-gray-800">
                      {charge.subjectName || charge.subject?.name || '-'}
                    </td>
                    <td className="py-3 px-2 sm:px-4 hidden sm:table-cell">
                      {charge.type === 'SUBSCRIPTION' ? 'اشتراك شهري' : 'حصة منفردة'}
                    </td>
                    <td className="py-3 px-2 sm:px-4 font-bold text-gray-900 font-mono whitespace-nowrap">
                      {formatEGP(charge.amount)}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs text-gray-500 hidden lg:table-cell">
                      {charge.source === 'ATTENDANCE' ? 'حضور حصة' : 'تأكيد شهري'}
                    </td>
                    <td className="py-3 px-2 sm:px-4">
                      {charge.status === 'PAID' && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700">
                          مدفوع
                        </span>
                      )}
                      {charge.status === 'UNPAID' && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-700">
                          مستحق غير مدفوع
                        </span>
                      )}
                      {charge.status === 'WAIVED' && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700">
                          معفى
                        </span>
                      )}
                    </td>
                    {canManageFinancial && (
                      <td className="py-3 px-2 sm:px-4 text-center">
                        {charge.status === 'UNPAID' && (
                          <button
                            type="button"
                            onClick={() => setWaiveChargeId(charge.id)}
                            className="text-[10px] sm:text-xs text-purple-600 hover:text-purple-800 font-bold px-2 py-1 bg-purple-50 rounded-lg hover:bg-purple-100 cursor-pointer whitespace-nowrap"
                          >
                            إعفاء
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
        {voidedCharges.length > 0 && (
          <details className="mx-3 mb-3 rounded-xl border border-gray-200 bg-gray-50">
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
      </div>

      {/* Payments History Section */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <Banknote className="w-5 h-5 text-emerald-600" />
            <span>سجل المدفوعات المسددة</span>
          </h3>
          <span className="text-xs text-gray-500">
            {activePaymentGroups.length} دفعة
          </span>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-gray-600 text-xs font-bold border-b border-gray-200">
              <tr>
                <th className="py-3 px-2 sm:px-4">تاريخ الاستلام</th>
                <th className="py-3 px-2 sm:px-4">المادة</th>
                <th className="py-3 px-2 sm:px-4">إجمالي الدفعة</th>
                <th className="py-3 px-2 sm:px-4 hidden lg:table-cell">المسؤول عن التسجيل</th>
                <th className="py-3 px-2 sm:px-4 hidden sm:table-cell">الرسوم المسددة</th>
                <th className="py-3 px-2 sm:px-4">الحالة</th>
                {isAdmin && <th className="py-3 px-2 sm:px-4 text-center">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {activePaymentGroups.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="py-8 text-center text-gray-400">
                    لا توجد مدفوعات مؤكدة
                  </td>
                </tr>
              ) : (
                activePaymentGroups.map((group) => (
                  <tr key={group.id} className="hover:bg-gray-50/50">
                    <td className="py-3 px-2 sm:px-4 font-semibold text-gray-700 whitespace-nowrap">
                      {group.receivedOn}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs font-bold text-gray-800">
                      {group.subject?.name || '-'}
                    </td>
                    <td className="py-3 px-2 sm:px-4 font-bold text-emerald-600 font-mono whitespace-nowrap">
                      {formatEGP(group.totalAmount)}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs text-gray-500 hidden lg:table-cell">
                      {group.recordedBy?.name || group.user?.name || '-'}
                    </td>
                    <td className="py-3 px-2 sm:px-4 text-xs text-gray-600 hidden sm:table-cell">
                      {group.payments?.length || 0} بنود رسوم
                    </td>
                    <td className="py-3 px-2 sm:px-4">
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700">
                        مؤكدة
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="py-3 px-2 sm:px-4 text-center">
                        {!group.isVoided && (
                          <button
                            type="button"
                            onClick={() => setVoidPaymentGroupId(group.id)}
                            className="text-[10px] sm:text-xs text-red-600 hover:text-red-800 font-bold px-2 py-1 bg-red-50 rounded-lg hover:bg-red-100 cursor-pointer whitespace-nowrap"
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

        <div className="md:hidden p-3 space-y-2">
          {activePaymentGroups.length === 0 ? (
            <p className="py-5 text-center text-sm text-gray-400">لا توجد مدفوعات مؤكدة</p>
          ) : (
            activePaymentGroups.map((group) => (
              <div
                key={group.id}
                className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-gray-100 p-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500">
                    {group.receivedOn}
                    {group.subject?.name ? ` · ${group.subject.name}` : ''}
                  </p>
                  <p className="mt-1 break-words font-bold text-emerald-700">
                    {formatEGP(group.totalAmount)}
                  </p>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setVoidPaymentGroupId(group.id)}
                    className="min-h-11 shrink-0 rounded-lg bg-red-50 px-3 text-xs font-bold text-red-700"
                  >
                    إلغاء
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {voidedPaymentGroups.length > 0 && (
          <details className="mx-3 mb-3 rounded-xl border border-gray-200 bg-gray-50">
            <summary className="cursor-pointer px-4 py-3 text-sm font-bold text-gray-600">
              عرض المدفوعات الملغاة ({voidedPaymentGroups.length})
            </summary>
            <ul className="divide-y divide-gray-200 px-4">
              {voidedPaymentGroups.map((group) => (
                <li
                  key={group.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                >
                  <span className="text-gray-600">
                    {group.receivedOn}
                    {group.subject?.name ? ` · ${group.subject.name}` : ''}
                  </span>
                  <span className="font-bold text-gray-500">{formatEGP(group.totalAmount)}</span>
                  <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-bold text-gray-600">
                    ملغاة
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {/* Edit Modal (FR-STU-07) */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">تعديل بيانات الطالب</h3>
            <form onSubmit={handleSaveEdit} className="space-y-4 text-sm">
              <div>
                <label className="block font-bold text-gray-700 mb-1">اسم الطالب رباعي</label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">
                  تاريخ الالتحاق
                  {!canEditEnrollment && (
                    <span className="text-xs text-amber-600 font-normal mr-2">
                      (مقفل لوجود حضور أو رسوم)
                    </span>
                  )}
                </label>
                <input
                  type="date"
                  required
                  disabled={!canEditEnrollment}
                  value={editEnrollmentDate}
                  onChange={(e) => setEditEnrollmentDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl disabled:opacity-50"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">هاتف الطالب</label>
                  <input
                    type="tel"
                    value={editStudentPhone}
                    onChange={(e) => setEditStudentPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-left font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">هاتف ولي الأمر</label>
                  <input
                    type="tel"
                    value={editGuardianPhone}
                    onChange={(e) => setEditGuardianPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl text-left font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">اسم ولي الأمر</label>
                <input
                  type="text"
                  value={editGuardianName}
                  onChange={(e) => setEditGuardianName(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">المدرسة</label>
                <input
                  type="text"
                  value={editSchool}
                  onChange={(e) => setEditSchool(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">ملاحظات</label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-300 rounded-xl resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsEditOpen(false)}
                  className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {isSavingEdit ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Status Toggle Modal */}
      <ConfirmModal
        isOpen={isStatusModalOpen}
        title={student.status === 'ACTIVE' ? 'تعطيل حساب الطالب' : 'إعادة تفعيل الطالب'}
        message={
          student.status === 'ACTIVE'
            ? 'سيتم تحويل حالة الطالب إلى "غير نشط". لن يظهر في البحث الافتراضي للحضور ولن يشمله تأكيد الاشتراكات الشهرية القادمة مع الحفاظ الكامل على كافة سجلاته وديونه.'
            : 'سيتم إعادة تفعيل الطالب إلى "نشط"، وسيطبق عليه نظام محاسبة الحصص تلقائياً للشهر الحالي.'
        }
        confirmText={student.status === 'ACTIVE' ? 'تعطيل الطالب' : 'تفعيل الطالب'}
        isDanger={student.status === 'ACTIVE'}
        isLoading={isSavingStatus}
        onConfirm={handleToggleStatus}
        onCancel={() => setIsStatusModalOpen(false)}
      />

      {/* Reopen Month Confirmation Modal (SRS v2.0 - Admin Only) */}
      <ConfirmModal
        isOpen={!!reopenBilling}
        title={`إعادة ضبط طريقة الدفع لمادة (${reopenBilling?.subjectName ?? ''}) لشهر (${reopenBilling?.month ?? ''})`}
        message="وفقاً لـ (SRS v2.0 / PERM-11)، سيؤدي هذا الإجراء إلى فتح الشهر مجدداً لهذه المادة فقط وإلغاء رسومها غير المسددة أو المعفاة. إذا كانت هناك رسوم مسددة، يجب إلغاء دفعة السداد أولاً."
        confirmText="تأكيد إعادة الضبط"
        isDanger={false}
        isLoading={isReopening}
        onConfirm={handleReopenMonth}
        onCancel={() => setReopenBilling(null)}
      />

      <ConfirmModal
        isOpen={!!billingMethodChange}
        title={`تغيير طريقة المحاسبة لمادة (${billingMethodChange?.subjectName ?? ''})`}
        message={
          billingMethodChange?.method === 'SUBSCRIPTION'
            ? 'سيتم اعتماد الاشتراك الشهري لهذه المادة برسوم مستحقة دون تحصيل الآن، وإلغاء رسوم الحصص لها هذا الشهر وحذف دفعاتها المسجلة فقط. هل تريد المتابعة؟'
            : 'سيتم اعتماد نظام الحصة لهذه المادة وإلغاء الاشتراك الشهري غير المسدد لها هذا الشهر، وإنشاء رسوم مستحقة للحصص التي لا تحمل رسوماً فعالة. هل تريد المتابعة؟'
        }
        confirmText="تأكيد التغيير"
        isDanger={billingMethodChange?.method === 'SUBSCRIPTION'}
        isLoading={isChangingBillingMethod}
        onConfirm={handleChangeBillingMethod}
        onCancel={() => setBillingMethodChange(null)}
      />

      {/* Remove subject enrollment (current month) */}
      <ConfirmModal
        isOpen={!!removeSubject}
        title={`إلغاء تسجيل مادة (${removeSubject?.name ?? ''})`}
        message="سيتم إلغاء تسجيل هذه المادة من الشهر الحالي فقط مع الاحتفاظ بسجلها التاريخي. سيتم إلغاء الرسوم غير المسددة أو المعفاة لهذه المادة في الشهر الحالي. لا يمكن الإلغاء إذا كانت هناك دفعة مسددة."
        confirmText="تأكيد إلغاء التسجيل"
        isDanger={true}
        isLoading={isRemovingSubject}
        onConfirm={handleRemoveSubject}
        onCancel={() => setRemoveSubject(null)}
      />

      {/* Soft-delete confirmation */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-red-200">
            <div className="flex items-center gap-3 text-red-600 mb-3">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-lg font-bold">حذف الطالب من السجل النشط</h3>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed mb-4">
              سيتم إخفاء الطالب ({student.fullName}) من قوائم الطلاب والحضور مع الاحتفاظ بكافة سجلات الحضور والرسوم والمدفوعات والتقارير التاريخية.
            </p>
            <div className="mb-4">
              <label className="block text-xs font-bold text-gray-700 mb-1">
                لتأكيد الحذف، اكتب اسم الطالب كاملاً: <span className="text-red-600">{student.fullName}</span>
              </label>
              <input
                type="text"
                value={deleteConfirmationText}
                onChange={(e) => setDeleteConfirmationText(e.target.value)}
                placeholder="اكتب اسم الطالب هنا للتأكيد"
                className="w-full px-3 py-2 bg-red-50/50 border border-red-200 rounded-xl text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 border rounded-xl text-gray-600 hover:bg-gray-50 text-sm cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={deleteConfirmationText.trim() !== student.fullName.trim() || isDeleting}
                onClick={handleDeleteStudent}
                className="px-5 py-2 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 text-sm disabled:opacity-40 cursor-pointer"
              >
                {isDeleting ? 'جاري الحذف...' : 'حذف من السجل النشط'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Void Payment Group Modal */}
      <ConfirmModal
        isOpen={!!voidPaymentGroupId}
        title="إلغاء دفعة مسددة"
        message="هل أنت متأكد من رغبتك في إلغاء هذه الدفعة ككل؟ ستتغير حالة الرسوم المرتبطة وفق شهر الاستحقاق."
        confirmText="تأكيد الإلغاء"
        isDanger={true}
        isLoading={isVoidingPayment}
        onConfirm={handleVoidPaymentGroup}
        onCancel={() => setVoidPaymentGroupId(null)}
      />

      {/* Waive Charge Modal */}
      <ConfirmModal
        isOpen={!!waiveChargeId}
        title="إعفاء من الرسوم"
        message="هل أنت متأكد من إعفاء الطالب من هذا الرسم بالكامل؟ سيتم تغيير حالة الرسم إلى (معفى) واستبعاده من إجمالي المبالغ المستحقة."
        confirmText="تأكيد الإعفاء"
        isDanger={false}
        isLoading={isWaivingCharge}
        onConfirm={handleWaiveCharge}
        onCancel={() => setWaiveChargeId(null)}
      />
    </div>
  );
}

export default function StudentDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center py-24">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      }
    >
      <StudentDetailContent />
    </Suspense>
  );
}

const ARABIC_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'انتهت جلسة الدخول، يرجى تسجيل الدخول مرة أخرى',
  FORBIDDEN: 'ليس لديك صلاحية لتنفيذ هذا الإجراء',
  VALIDATION_ERROR: 'البيانات المدخلة غير صحيحة، يرجى مراجعة الحقول والمحاولة مرة أخرى',
  STUDENT_NOT_FOUND: 'لم يتم العثور على بيانات الطالب',
  STUDENT_DELETED: 'لا يمكن تنفيذ العملية على طالب محذوف من السجل النشط',
  CHARGE_NOT_FOUND: 'لم يتم العثور على بند الرسوم المحدد',
  CHARGE_VOIDED: 'لا يمكن إعفاء رسم ملغي',
  CHARGE_PAID: 'لا يمكن إعفاء رسم تم سداده',
  CHARGE_ALREADY_WAIVED: 'تم إعفاء هذا الرسم من قبل',
  SUBJECT_NOT_FOUND: 'المادة الدراسية المحددة غير موجودة',
  LEVEL_NOT_FOUND: 'المستوى الدراسي المحدد غير موجود',
  SUBJECT_INACTIVE: 'المادة الدراسية غير مفعّلة',
  LEVEL_INACTIVE: 'المستوى الدراسي غير مفعّل',
  ENROLLMENT_DATE_LOCKED: 'لا يمكن تعديل تاريخ الالتحاق لوجود حضور أو رسوم مسجلة',
  STATUS_UNCHANGED: 'حالة الطالب مطابقة بالفعل للحالة المطلوبة',
  NO_COMBINATION: 'لا يوجد مستوى دراسي مسجل للطالب في هذا الشهر',
  COMBINATION_MISMATCH: 'مستوى الطالب لا يطابق مستوى الحصة المحددة',
  SUBJECT_EXISTS: 'توجد مادة دراسية بنفس الاسم بالفعل',
  LEVEL_EXISTS: 'يوجد مستوى دراسي بنفس الاسم داخل هذه المادة',
  SUBJECT_HAS_ACTIVE_STUDENTS: 'لا يمكن تعطيل المادة لوجود طلاب نشطين بها',
  LEVEL_HAS_ACTIVE_STUDENTS: 'لا يمكن تعطيل المستوى لوجود طلاب نشطين به',
  INVALID_MONTH: 'صيغة الشهر غير صحيحة',
  CHARGE_ALREADY_PAID: 'لا يمكن تغيير طريقة المحاسبة لوجود اشتراك مسدد لهذا الشهر',
  SUBSCRIPTION_WAIVED: 'تم إعفاء اشتراك هذا الشهر، ولا يمكن تسجيل سداد له أو إلغاء الإعفاء',
  FUTURE_MONTH_BILLING: 'لا يمكن تأكيد محاسبة شهر مستقبلي',
  ATTENDANCE_ALREADY_EXISTS: 'تم تسجيل حضور هذا الطالب في هذه الحصة بالفعل',
  ATTENDANCE_VOIDED: 'لا يمكن إلغاء حضور ملغي بالفعل',
};

/**
 * Keep user-facing errors Arabic. Backend messages are English by design,
 * so known error codes are mapped here and unknown ones fall back to a
 * clear Arabic message instead of leaking raw server text.
 */
export function getArabicErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object') {
    const err = error as { code?: string; message?: string; status?: number };

    if (err.code && ARABIC_MESSAGES[err.code]) {
      return ARABIC_MESSAGES[err.code];
    }

    if (typeof err.message === 'string' && /[\u0600-\u06FF]/.test(err.message)) {
      return err.message;
    }

    if (err.status === 401) return 'انتهت جلسة الدخول، يرجى تسجيل الدخول مرة أخرى';
    if (err.status === 403) return 'ليس لديك صلاحية لتنفيذ هذا الإجراء';
    if (err.status === 404) return 'لم يتم العثور على البيانات المطلوبة';
    if (err.status === 400) return 'تعذر تنفيذ العملية، يرجى مراجعة البيانات المدخلة';
    if (err.status && err.status >= 500) return 'حدث خطأ في الخادم، يرجى المحاولة لاحقاً';
  }

  return fallback;
}

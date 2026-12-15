const ARABIC_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'انتهت جلسة الدخول، يرجى تسجيل الدخول مرة أخرى',
  FORBIDDEN: 'ليس لديك صلاحية لتنفيذ هذا الإجراء',
  VALIDATION_ERROR: 'البيانات المدخلة غير صحيحة، يرجى مراجعة الحقول والمحاولة مرة أخرى',
  STUDENT_NOT_FOUND: 'لم يتم العثور على بيانات الطالب',
  STUDENT_DELETED: 'لا يمكن تنفيذ العملية على طالب محذوف من السجل النشط',
  STUDENT_INACTIVE: 'الطالب غير نشط، يرجى إعادة تفعيله أولاً',
  STUDENT_NOT_ELIGIBLE: 'الطالب غير مؤهل لهذه العملية في الشهر المحدد',
  DUPLICATE_STUDENTS: 'تم اختيار نفس الطالب أكثر من مرة',
  CHARGE_NOT_FOUND: 'لم يتم العثور على بند الرسوم المحدد',
  CHARGE_VOIDED: 'لا يمكن إعفاء رسم ملغي',
  CHARGE_PAID: 'لا يمكن تنفيذ العملية لوجود رسم مسدد. يرجى إلغاء الدفعة أولاً',
  CHARGE_ALREADY_PAID: 'تم سداد هذا الرسم بالفعل',
  CHARGE_ALREADY_WAIVED: 'تم إعفاء هذا الرسم من قبل',
  CHARGE_NOT_UNPAID: 'لا يمكن سداد رسم غير مستحق',
  CHARGE_STUDENT_MISMATCH: 'الرسوم المحددة لا تنتمي لهذا الطالب',
  NO_CHARGES_SELECTED: 'يجب اختيار رسم واحد على الأقل',
  INVALID_CHARGES: 'أحد الرسوم المحددة غير صحيح',
  SUBJECT_NOT_FOUND: 'المادة الدراسية المحددة غير موجودة',
  LEVEL_NOT_FOUND: 'المستوى الدراسي المحدد غير موجود',
  SUBJECT_INACTIVE: 'المادة الدراسية غير مفعّلة',
  LEVEL_INACTIVE: 'المستوى الدراسي غير مفعّل',
  SUBJECT_REQUIRED: 'يجب اختيار مادة دراسية واحدة على الأقل',
  LEVEL_REQUIRED: 'يجب اختيار المستوى الدراسي',
  SUBJECT_NOT_IN_LEVEL: 'المادة المحددة غير متاحة داخل المستوى الدراسي للطالب',
  SUBJECT_NOT_ENROLLED: 'الطالب غير مسجل في هذه المادة خلال الشهر المحدد',
  LEVEL_SUBJECT_MISMATCH: 'المستوى الدراسي المحدد لا يقدّم هذه المادة',
  LEVEL_SUBJECT_NOT_FOUND: 'هذه المادة غير مرتبطة بالمستوى الدراسي المحدد',
  LEVEL_SUBJECT_IN_USE: 'لا يمكن إزالة المادة من المستوى لوجود سجل تسجيل طلاب بها',
  LEVEL_SUBJECT_HAS_ACTIVE_STUDENTS: 'لا يمكن تعطيل المادة داخل المستوى لوجود طلاب مسجلين بها',
  ENROLLMENT_NOT_FOUND: 'لا يوجد تسجيل لهذه المادة في الشهر المحدد',
  MISSING_PARAMS: 'بيانات الطلب غير مكتملة، يرجى تحديد المستوى والمادة',
  ENROLLMENT_DATE_LOCKED: 'لا يمكن تعديل تاريخ الالتحاق لوجود حضور أو رسوم مسجلة',
  STATUS_UNCHANGED: 'حالة الطالب مطابقة بالفعل للحالة المطلوبة',
  NO_COMBINATION: 'لا يوجد مستوى دراسي مسجل للطالب في هذا الشهر',
  COMBINATION_MISMATCH: 'مستوى الطالب لا يطابق مستوى الحصة المحددة',
  SUBJECT_EXISTS: 'توجد مادة دراسية بنفس الاسم بالفعل',
  LEVEL_EXISTS: 'يوجد مستوى دراسي بنفس الاسم بالفعل',
  SUBJECT_HAS_ACTIVE_STUDENTS: 'لا يمكن تعطيل المادة لوجود طلاب نشطين بها',
  LEVEL_HAS_ACTIVE_STUDENTS: 'لا يمكن تعطيل المستوى لوجود طلاب نشطين به',
  SUBJECT_LEVEL_INACTIVE: 'المستوى الدراسي المرتبط بالمادة غير مفعّل',
  INVALID_MONTH: 'صيغة الشهر غير صحيحة',
  INVALID_DATE: 'صيغة التاريخ غير صحيحة',
  INVALID_ID: 'المعرّف المحدد غير صحيح',
  INVALID_STATUS: 'قيمة الحالة المحددة غير صحيحة',
  INVALID_PAYMENT_METHOD: 'طريقة المحاسبة المحددة غير صحيحة',
  INVALID_FILTERS: 'فلاتر البحث غير صحيحة، يرجى مراجعتها',
  PAST_MONTH_FEES: 'لا يمكن تحديد رسوم لأشهر سابقة',
  FEES_FROZEN:
    'لا يمكن تعديل رسوم هذا الشهر لوجود رسوم مسجلة بالفعل. يمكن تطبيق التعديل من شهر قادم',
  SUBSCRIPTION_WAIVED: 'تم إعفاء اشتراك هذه المادة لهذا الشهر، ولا يمكن تسجيل سداد له أو إلغاء الإعفاء',
  FUTURE_MONTH_BILLING: 'لا يمكن تأكيد محاسبة شهر مستقبلي',
  MONTH_NOT_CONFIRMED: 'هذا الشهر غير مؤكد لهذه المادة',
  MONTH_LOCKED_PER_LESSON:
    'طريقة المحاسبة لهذه المادة مقفلة بنظام الحصة الواحدة لهذا الشهر. يمكن للمدير إعادة ضبط طريقة الدفع من صفحة ملف الطالب',
  PAYMENT_SUBJECT_MISMATCH:
    'لا يمكن تحصيل مواد مختلفة في نفس الإيصال. يرجى تسجيل دفعة منفصلة لكل مادة',
  PAYMENT_GROUP_NOT_FOUND: 'لم يتم العثور على إيصال الدفع المحدد',
  FUTURE_PAYMENT_DATE: 'لا يمكن تسجيل دفعة بتاريخ مستقبلي',
  PAYMENT_DATE_TOO_OLD: 'لا يمكن تسجيل دفعة إلا في الشهر الحالي أو السابق',
  ALREADY_VOIDED: 'تم إلغاء هذا السجل من قبل',
  ATTENDANCE_ALREADY_EXISTS: 'تم تسجيل حضور هذا الطالب في هذه الحصة بالفعل',
  DUPLICATE_ATTENDANCE: 'تم تسجيل حضور هذا الطالب في هذه الحصة بالفعل',
  ATTENDANCE_NOT_FOUND: 'لم يتم العثور على سجل الحضور المحدد',
  ATTENDANCE_VOIDED: 'لا يمكن إلغاء حضور ملغي بالفعل',
  NO_LESSON_ON_DATE: 'لا توجد حصة لهذه المادة في هذا المستوى بالتاريخ المحدد',
  FUTURE_DATE: 'لا يمكن تسجيل حضور بتاريخ مستقبلي',
  DATE_TOO_OLD: 'لا يمكن تسجيل الحضور إلا في الشهر الحالي أو السابق',
  BEFORE_ENROLLMENT: 'تاريخ الحضور قبل تاريخ التحاق الطالب',
  INACTIVE_ON_DATE: 'كان الطالب غير نشط في التاريخ المحدد، ولا يمكن تسجيل حضور له',
  EXAM_NOT_FOUND: 'لم يتم العثور على الامتحان المحدد',
  INVALID_MAX_SCORE: 'الدرجة النهائية غير صحيحة',
  INVALID_SCORE: 'الدرجة المدخلة غير صحيحة',
  SCORE_EXCEEDS_MAX: 'الدرجة المدخلة أكبر من الدرجة النهائية',
  INVALID_TITLE: 'اسم الامتحان غير صحيح',
  RATE_LIMIT_EXCEEDED: 'تم تجاوز عدد المحاولات المسموح. يرجى المحاولة لاحقاً',
  INVALID_PHONE: 'رقم الهاتف المدخل غير صحيح',
  INVALID_INQUIRY: 'بيانات الاستعلام غير صحيحة',
  PARENT_INQUIRY_NOT_FOUND: 'لم يتم العثور على طالب مسجل بهذا الرقم',
  USER_NOT_FOUND: 'لم يتم العثور على حساب المستخدم',
  USERNAME_EXISTS: 'اسم المستخدم مستخدم بالفعل',
  INVALID_CREDENTIALS: 'اسم المستخدم أو كلمة المرور غير صحيحة',
  INVALID_PASSWORD: 'كلمة المرور غير صحيحة',
  INVALID_ROLE: 'الدور المحدد غير صحيح',
  ACCOUNT_DISABLED: 'هذا الحساب معطّل، يرجى التواصل مع المدير',
  CANNOT_DEACTIVATE_ADMIN: 'لا يمكن تعطيل حساب المدير',
  CANNOT_RESET_OWN: 'لا يمكن إعادة تعيين كلمة مرور حسابك من هنا',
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

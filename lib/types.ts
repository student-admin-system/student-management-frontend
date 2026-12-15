export type Role = 'ADMIN' | 'ASSISTANT';

export type StudentStatus = 'ACTIVE' | 'INACTIVE';

export type BillingMethod = 'SUBSCRIPTION' | 'PER_LESSON';

export type ChargeType = 'SUBSCRIPTION' | 'PER_LESSON';

export type ChargeStatus = 'UNPAID' | 'PAID' | 'VOIDED' | 'WAIVED';

export type ChargeSource = 'ATTENDANCE' | 'MONTHLY_CONFIRMATION';

export interface User {
  id: string;
  username: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  isActive: boolean;
  /** Levels where this subject is offered (derived from LevelSubject). */
  levels?: Level[];
}

export interface Exam {
  id: string;
  subjectId: string;
  levelId: string;
  title: string;
  date: string;
  month: string;
  maxScore: string;
  subject: { id: string; name: string };
  level: { id: string; name: string };
  _count?: { results: number };
}

export interface ExamStudent {
  id: string;
  studentNumber: number;
  fullName: string;
  score: string | null;
  status: 'GRADED' | 'ABSENT';
}

export interface StudentExamResult {
  id: string;
  title: string;
  date: string;
  month: string;
  maxScore: string;
  score: string | null;
  status: 'GRADED' | 'ABSENT';
  subject: { id: string; name: string };
  level: { id: string; name: string };
}

/**
 * A subject as offered by a shared level (LevelSubject row).
 * `isOffered` mirrors `LevelSubject.isActive`.
 */
export interface LevelOfferedSubject {
  id: string;
  name: string;
  isActive: boolean;
  levelSubjectId: string;
  isOffered: boolean;
}

export interface LevelSubject {
  id: string;
  levelId: string;
  subjectId: string;
  isActive: boolean;
  subject?: Subject;
  level?: Level;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * A level is a shared stage (for example "الصف الأول"). It is not owned by a
 * single subject: `subjects` lists every subject offered at that level, while
 * `subjectId` / `subject` are selection helpers pointing at the first (or the
 * explicitly filtered) offering.
 */
export interface Level {
  id: string;
  name: string;
  isActive: boolean;
  subjectId?: string;
  subject?: Subject;
  subjects?: LevelOfferedSubject[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MonthlyBillingState {
  id: string;
  studentId: string;
  subjectId: string;
  month: string;
  isConfirmed: boolean;
  method?: BillingMethod;
  billingMethod?: BillingMethod;
  confirmedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  subject?: Subject;
}

export interface Fee {
  id: string;
  levelId: string;
  subjectId: string;
  month: string; // YYYY-MM
  subscriptionFee: number | string;
  perLessonFee: number | string;
  createdAt?: string;
  level?: Level;
  subject?: Subject;
}

/** Subject enrollment of a student within their single level. */
export interface StudentSubjectEnrollment {
  id: string;
  studentId: string;
  levelId: string;
  subjectId: string;
  subjectStudentNumber: number;
  month: string;
  endedMonth?: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  subject?: Subject;
  level?: Level;
}

/** Monthly record of the student's single level. */
export interface StudentLevelHistory {
  id: string;
  studentId: string;
  levelId: string;
  month: string;
  level?: Level;
}

export interface StudentStatusHistory {
  id: string;
  studentId: string;
  status: StudentStatus;
  deletedAt?: string | null;
  effectiveDate: string;
}

export interface Charge {
  id: string;
  studentId: string;
  levelId?: string | null;
  subjectId?: string | null;
  month: string; // YYYY-MM
  billedMonth?: string;
  type: ChargeType;
  amount: number | string;
  source: ChargeSource;
  status: ChargeStatus;
  attendanceId?: string | null;
  voidedAt?: string | null;
  waivedAt?: string | null;
  payment?: Payment | null;
  createdAt: string;
  subjectName?: string | null;
  levelName?: string | null;
  subject?: { id: string; name: string } | null;
  level?: { id: string; name: string } | null;
}

export interface Payment {
  id: string;
  studentId: string;
  chargeId: string;
  amount: number | string;
  receivedOn: string;
  userId?: string;
  recordedById?: string;
  paymentGroupId: string;
  isVoided: boolean;
  createdAt: string;
  charge?: Charge;
  user?: { name: string };
  recordedBy?: { id: string; name: string };
}

export interface PaymentGroup {
  id: string;
  studentId: string;
  subjectId?: string | null;
  receivedOn: string;
  totalAmount: number | string;
  userId?: string;
  recordedById?: string;
  isVoided: boolean;
  createdAt?: string;
  entryTimestamp?: string;
  payments: Payment[];
  user?: { name: string };
  recordedBy?: { id?: string; name: string };
  subject?: { id: string; name: string } | null;
}

export interface Attendance {
  id: string;
  studentId: string;
  lessonId: string;
  userId?: string;
  recordedById?: string;
  isVoided: boolean;
  createdAt?: string;
  entryTimestamp?: string;
  lessonNumber?: number;
  student?: Student;
  lesson?: {
    id: string;
    levelId: string;
    subjectId: string;
    date: string;
    level?: Level;
    subject?: Subject;
  };
  charge?: Charge | null;
  user?: { name: string };
  recordedBy?: { id?: string; name: string };
  charges?: Array<{
    type: 'SUBSCRIPTION' | 'PER_LESSON';
    status: ChargeStatus;
    payments?: Array<{ id: string }>;
  }>;
}

export interface StudentAttendanceReportItem {
  lessonId: string;
  date: string;
  month?: string;
  lessonNumber: number;
  monthlyLessonNumber?: number;
  levelId?: string;
  levelName?: string;
  subjectId?: string;
  subjectName?: string;
  combination?: string;
  status: 'PRESENT' | 'ABSENT';
  statusLabel?: string;
  attendanceId?: string | null;
  entryTimestamp?: string | null;
  recordedBy?: { id?: string; name: string } | null;
  recordedByName?: string | null;
  isVoided?: boolean;
}

export interface StudentAttendanceReport {
  data?: StudentAttendanceReportItem[];
  total?: number;
  page?: number;
  limit?: number;
  totalPages?: number;
  pagination?: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
  student: {
    id: string;
    studentNumber: number;
    fullName: string;
    deletedAt?: string | null;
    levelName?: string;
    subjectName?: string;
    combination?: string;
    status: string;
    enrollmentDate?: string;
  };
  summary: {
    totalHeld: number;
    totalAttended: number;
    totalAbsent: number;
  };
  selectedSubjectId?: string | null;
  subjects?: Array<{
    subjectId: string;
    subjectName: string;
    subjectStudentNumber: number;
  }>;
  subjectBreakdown?: Array<{
    subjectId: string;
    subjectName: string;
    totalHeld: number;
    totalAttended: number;
    totalAbsent: number;
  }>;
  records: StudentAttendanceReportItem[];
  lessons?: StudentAttendanceReportItem[];
}

/** Compact subject row returned in student lists (per-subject number). */
export interface StudentSubjectSummary {
  subjectId: string;
  subjectName: string;
  subjectStudentNumber: number;
  levelId?: string;
  levelName?: string;
}

/** Active subject of the student's profile, as returned by `currentSubjects`. */
export interface StudentCurrentSubject {
  id: string;
  name: string;
  subjectId: string;
  subjectStudentNumber: number;
  enrollmentId: string;
  levelId: string;
  levelName: string;
}

export interface Student {
  id: string;
  studentNumber: number;
  fullName: string;
  enrollmentDate: string;
  studentPhone?: string | null;
  guardianName?: string | null;
  guardianPhone?: string | null;
  school?: string | null;
  notes?: string | null;
  status: StudentStatus;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  levelId?: string | null;
  currentLevel?: Level | null;
  combination?: string | null;
  levelName?: string | null;
  subjectName?: string | null;
  subjectId?: string | null;
  subjects?: StudentSubjectSummary[];
  subjectStudentNumbers?: StudentSubjectSummary[];
  currentCombination?: string | null;
  currentSubjects?: StudentCurrentSubject[];
  enrollments?: StudentSubjectEnrollment[];
  levelHistories?: StudentLevelHistory[];
  statusHistories?: StudentStatusHistory[];
  attendances?: Attendance[];
  charges?: Charge[];
  paymentGroups?: PaymentGroup[];
  billingStates?: MonthlyBillingState[];
  monthlyBillingState?: MonthlyBillingState | null;
  monthlyBillingStates?: MonthlyBillingState[];
  hasWaivedSubscriptionCharge?: boolean;
  outstandingBalance?: number | string;
  totalCharged?: number | string;
  totalPaid?: number | string;
  totalWaived?: number | string;
  totals?: {
    charged: string;
    paid: string;
    waived: string;
    outstanding: string;
  };
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type DailyAttendanceStatusFilter = 'ALL' | 'PRESENT' | 'ABSENT';
export type DailyAttendancePaymentMethodFilter = 'ALL' | 'SUBSCRIPTION' | 'PER_LESSON';

export interface DailyAttendanceReportRow {
  id: string;
  studentId: string;
  studentNumber: number;
  fullName: string;
  deletedAt?: string | null;
  status: 'PRESENT' | 'ABSENT';
  paymentMethod: BillingMethod | null;
  billingMethod?: BillingMethod | null;
  attendanceId?: string | null;
  entryTimestamp?: string | null;
  recordedBy?: { id: string; name: string } | null;
}

export interface DailyAttendanceReport {
  data: DailyAttendanceReportRow[];
  rows: DailyAttendanceReportRow[];
  total: number;
  page: number;
  pageSize: number;
  limit: number;
  totalPages: number;
  pagination?: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
  lesson: {
    id: string;
    levelId: string;
    subjectId: string;
    date: string;
    level?: Level;
    subject?: Subject;
  } | null;
  lessonExists: boolean;
  lessonNumber: number;
  date: string;
  levelId: string;
  subjectId?: string;
  subjectName?: string;
  level?: Level;
  filters: {
    status: DailyAttendanceStatusFilter;
    paymentMethod: DailyAttendancePaymentMethodFilter;
  };
  summary: {
    totalStudents: number;
    presentCount: number;
    absentCount: number;
    subscriptionCount: number;
    perLessonCount: number;
    unconfirmedCount: number;
    filteredTotal: number;
  };
}

'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Alert } from '@/components/Alert';
import { api } from '@/lib/api';
import { getArabicErrorMessage } from '@/lib/errors';
import { formatEGP, formatNumber } from '@/lib/format';

interface ParentExamResult {
  id: string;
  title: string;
  date: string;
  maxScore: string;
  score: string | null;
  status: 'GRADED' | 'ABSENT';
  subject: { name: string };
  level: { name: string };
}

interface ParentInquiryStudent {
  student: {
    id: string;
    studentNumber: number;
    fullName: string;
    guardianName: string | null;
    enrollmentDate: string;
    status: 'ACTIVE' | 'INACTIVE';
  };
  month: string;
  enrollments: Array<{
    subject: { id: string; name: string };
    level: { id: string; name: string };
  }>;
  attendance: {
    attendedCount: number;
    absentCount: number;
    records: Array<{
      date: string;
      subject: string;
      level: string;
      status: 'ATTENDED' | 'ABSENT';
    }>;
  };
  billing: {
    method?: 'SUBSCRIPTION' | 'PER_LESSON' | null;
    isConfirmed?: boolean;
    subjects?: Array<{
      subjectId: string;
      subjectName: string;
      method: 'SUBSCRIPTION' | 'PER_LESSON' | null;
      isConfirmed: boolean;
    }>;
    dueAmount: string;
    dueMonths: Array<{ month: string; amount: string }>;
  };
  exams: ParentExamResult[];
}

interface ParentInquiryResponse {
  businessName?: string;
  month: string;
  students: ParentInquiryStudent[];
}

function getCairoMonth() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
  }).format(new Date());
}

function scoreText(score: string, maxScore: string) {
  return `${formatNumber(score)} / ${formatNumber(maxScore)}`;
}

export default function ParentInquiryPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const [businessName, setBusinessName] = useState('');
  const [tenantMissing, setTenantMissing] = useState(false);
  const [phone, setPhone] = useState('');
  const [month, setMonth] = useState(getCairoMonth);
  const [students, setStudents] = useState<ParentInquiryStudent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ businessName: string }>(`/parent-inquiry/${encodeURIComponent(slug)}`)
      .then((tenant) => setBusinessName(tenant.businessName))
      .catch(() => setTenantMissing(true));
  }, [slug]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!phone.trim()) {
      setError('اكتب رقم الموبايل المسجل في المدرسة.');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      setStudents([]);
      setHasSearched(false);
      const response = await api.post<ParentInquiryResponse>(`/parent-inquiry/${encodeURIComponent(slug)}`, {
        phone: phone.trim(),
        month,
      });
      setStudents(response.students);
      setHasSearched(true);
      if (response.businessName) setBusinessName(response.businessName);
    } catch (requestError) {
      setError(getArabicErrorMessage(requestError, 'مش قادرين نكمل الاستعلام. حاول تاني بعد شوية.'));
    } finally {
      setIsLoading(false);
    }
  };

  if (tenantMissing) {
    return (
      <main className="mx-auto min-w-0 max-w-xl space-y-2 rounded-2xl border border-gray-200 bg-white p-5 text-center shadow-xs sm:p-8">
        <h1 className="text-xl font-extrabold text-gray-900">البوابة مش متاحة</h1>
        <p className="text-sm leading-6 text-gray-600">مش قادرين نوصل للرابط ده. راجع الرابط مع المدرس.</p>
      </main>
    );
  }

  return (
    <div className="mx-auto min-w-0 max-w-4xl space-y-6 overflow-x-hidden">
      <header className="space-y-2">
        <h1 className="text-2xl font-extrabold text-gray-900">متابعة الطالب لولي الأمر</h1>
        {businessName && <p className="font-bold text-blue-800">{businessName}</p>}
        <p className="text-sm leading-6 text-gray-600">
          اكتب رقم الموبايل المسجل في المدرسة وحدد الشهر لمتابعة الحضور والاشتراكات والامتحانات.
        </p>
      </header>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      <form
        onSubmit={handleSubmit}
        className="grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:grid-cols-[minmax(0,1fr)_minmax(0,220px)_auto] sm:items-end sm:p-6"
      >
        <label className="min-w-0 text-sm font-bold text-gray-700">
          رقم الموبايل
          <input
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setStudents([]);
              setHasSearched(false);
            }}
            dir="ltr"
            placeholder="موبايل الطالب أو ولي الأمر"
            className="mt-1 min-h-12 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 text-left font-mono text-base outline-hidden focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <label className="min-w-0 text-sm font-bold text-gray-700">
          الشهر
          <input
            required
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setStudents([]);
              setHasSearched(false);
            }}
            lang="ar"
            dir="ltr"
            className="mt-1 min-h-12 w-full min-w-0 max-w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-base outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>
        <button
          type="submit"
          disabled={isLoading || !month}
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-bold text-white transition-colors hover:bg-indigo-700 disabled:opacity-60 sm:whitespace-nowrap"
        >
          {isLoading ? 'بنبحث...' : 'عرض بيانات الطالب'}
        </button>
      </form>

      {hasSearched && students.length === 0 && !error && (
        <p className="rounded-xl border border-gray-200 bg-white p-4 text-center text-sm text-gray-600">
          مفيش بيانات مطابقة للرقم والشهر دول. راجع رقم الموبايل المسجل في المدرسة وحاول تاني.
        </p>
      )}

      {isLoading && (
        <div className="flex items-center justify-center gap-3 rounded-xl bg-blue-50 p-5 text-sm font-semibold text-blue-800" role="status">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-700 border-t-transparent" />
          جاري تحميل بيانات الطلاب...
        </div>
      )}

      {students.map(({ student, month: resultMonth, enrollments, attendance, billing, exams }) => (
        <article
          key={student.id}
          className="min-w-0 space-y-5 overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-6"
        >
          <header className="flex min-w-0 flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
            <div className="min-w-0">
              <p className="font-mono text-xs font-bold text-blue-700">
                رقم الطالب <bdi dir="ltr">#{formatNumber(student.studentNumber)}</bdi>
              </p>
              <h2 className="mt-1 break-words text-xl font-extrabold text-gray-900">{student.fullName}</h2>
              {student.guardianName && (
                <p className="mt-1 text-sm text-gray-500">ولي الأمر: {student.guardianName}</p>
              )}
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${student.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
              {student.status === 'ACTIVE' ? 'نشط' : 'غير نشط'}
            </span>
          </header>

          <section className="space-y-2">
            <h3 className="font-bold text-gray-900">المادة والمستوى · {resultMonth}</h3>
            {enrollments.length ? (
              <ul className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                {enrollments.map((enrollment) => (
                  <li key={enrollment.subject.id} className="min-w-0 break-words rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
                    {enrollment.subject.name} — {enrollment.level.name}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">الطالب مش متسجل في مادة أو مستوى الشهر ده.</p>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-bold text-gray-900">الحضور والغياب</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs font-semibold text-emerald-700">حضور</p>
                <p className="mt-1 text-xl font-extrabold text-emerald-900">{formatNumber(attendance.attendedCount)}</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-xs font-semibold text-rose-700">غياب</p>
                <p className="mt-1 text-xl font-extrabold text-rose-900">{formatNumber(attendance.absentCount)}</p>
              </div>
            </div>
            {attendance.records.length > 0 && (
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100">
                {attendance.records.map((record, index) => (
                  <li key={`${record.date}-${index}`} className="flex min-w-0 flex-wrap items-center justify-between gap-2 p-3 text-sm">
                    <span className="min-w-0 break-words">
                      <span dir="ltr" className="font-mono text-gray-500">{record.date}</span>
                      <span className="text-gray-400"> · </span>
                      {record.subject} — {record.level}
                    </span>
                    <span className={`shrink-0 text-xs font-bold ${record.status === 'ATTENDED' ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {record.status === 'ATTENDED' ? 'حاضر' : 'غائب'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-bold text-gray-900">المستحقات</h3>
            {typeof billing?.dueAmount === 'string' && Array.isArray(billing.dueMonths) ? (
              <>
                <div className="rounded-xl bg-amber-50 p-4">
                  <p className="text-xs font-semibold text-amber-800">إجمالي المبلغ المتبقي عن كل الشهور</p>
                  <p className="mt-1 break-words text-xl font-extrabold text-amber-950">
                    {formatEGP(billing.dueAmount)}
                  </p>
                </div>
                {Array.isArray(billing.subjects) && billing.subjects.length > 0 && (
                  <ul className="space-y-2">
                    {billing.subjects.map((subject) => (
                      <li
                        key={subject.subjectId}
                        className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 p-3 text-sm"
                      >
                        <span className="min-w-0 break-words font-semibold text-gray-700">
                          {subject.subjectName}
                        </span>
                        <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">
                          {subject.isConfirmed
                            ? subject.method === 'SUBSCRIPTION'
                              ? 'اشتراك شهري'
                              : 'نظام بالحصة'
                            : 'لم تُحدد طريقة المحاسبة'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {billing.dueMonths.length > 0 ? (
                  <ul className="space-y-2">
                    {billing.dueMonths.map((dueMonth) => (
                      <li key={dueMonth.month} className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-gray-100 p-3 text-sm">
                        <span dir="ltr" className="font-mono font-semibold text-gray-700">{dueMonth.month}</span>
                        <span className="shrink-0 font-bold text-amber-800">{formatEGP(dueMonth.amount)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-gray-500">مفيش مبالغ متبقية.</p>
                )}
              </>
            ) : (
              <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
                مش قادرين نحمّل تفاصيل المبالغ المتبقية. حاول تاني بعد شوية.
              </p>
            )}
          </section>

          <section className="space-y-3">
            <h3 className="font-bold text-gray-900">الامتحانات والدرجات</h3>
            {exams.length ? (
              <ul className="space-y-2">
                {exams.map((exam) => (
                  <li key={exam.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-gray-800">
                        {exam.title}
                        {exam.subject?.name ? ` · ${exam.subject.name}` : ''}
                      </p>
                      <p dir="ltr" className="mt-1 font-mono text-xs text-gray-500">{exam.date}</p>
                    </div>
                    {exam.status === 'ABSENT' ? (
                      <span className="shrink-0 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">غائب</span>
                    ) : (
                      <span className="shrink-0 font-mono text-sm font-bold text-blue-800">{scoreText(exam.score ?? '0', exam.maxScore)}</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-500">مفيش امتحانات متسجلة الشهر ده.</p>
            )}
          </section>
        </article>
      ))}
    </div>
  );
}

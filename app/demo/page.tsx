'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  Check,
  ClipboardList,
  Home,
  Info,
  Search,
  Users,
  Wallet,
} from 'lucide-react';
import { formatEGP, formatNumber } from '@/lib/format';

type DemoSection = 'overview' | 'students' | 'attendance' | 'subscriptions' | 'exams';
type AttendanceStatus = 'حاضر' | 'غائب';

const demoStudents = [
  { id: 'demo-1001', number: 'T-1001', name: 'مريم أحمد حسن', level: 'الصف الأول الإعدادي', subjects: ['اللغة العربية', 'الرياضيات'], remaining: 250, mode: 'اشتراك شهري' },
  { id: 'demo-1002', number: 'T-1002', name: 'عمر محمد علي', level: 'الصف الثاني الإعدادي', subjects: ['العلوم'], remaining: 0, mode: 'بالحصة' },
  { id: 'demo-1003', number: 'T-1003', name: 'سلمى محمود إبراهيم', level: 'الصف الأول الثانوي', subjects: ['اللغة العربية', 'التاريخ'], remaining: 400, mode: 'اشتراك شهري' },
  { id: 'demo-1004', number: 'T-1004', name: 'يوسف خالد مصطفى', level: 'الصف الثالث الإعدادي', subjects: ['الرياضيات'], remaining: 150, mode: 'بالحصة' },
];

const demoAttendance = [
  { id: 'attendance-1', studentId: 'demo-1001', subject: 'اللغة العربية', date: '2026-12-18', status: 'حاضر' as AttendanceStatus },
  { id: 'attendance-2', studentId: 'demo-1002', subject: 'العلوم', date: '2026-12-18', status: 'غائب' as AttendanceStatus },
  { id: 'attendance-3', studentId: 'demo-1003', subject: 'التاريخ', date: '2026-12-17', status: 'حاضر' as AttendanceStatus },
  { id: 'attendance-4', studentId: 'demo-1004', subject: 'الرياضيات', date: '2026-12-17', status: 'غائب' as AttendanceStatus },
];

const demoSubscriptions = [
  { id: 'subscription-1', studentId: 'demo-1001', month: '2026-12', amount: 600, mode: 'شهري', paid: false },
  { id: 'subscription-2', studentId: 'demo-1002', month: '2026-12', amount: 450, mode: 'بالحصة', paid: true },
  { id: 'subscription-3', studentId: 'demo-1003', month: '2026-12', amount: 700, mode: 'شهري', paid: false },
  { id: 'subscription-4', studentId: 'demo-1004', month: '2026-12', amount: 500, mode: 'بالحصة', paid: false },
];

const demoExams = [
  { id: 'exam-1', studentId: 'demo-1001', title: 'اختبار الوحدة الأولى', subject: 'اللغة العربية', score: 18, outOf: 20 },
  { id: 'exam-2', studentId: 'demo-1002', title: 'اختبار الشهر', subject: 'العلوم', score: 16, outOf: 20 },
  { id: 'exam-3', studentId: 'demo-1003', title: 'مراجعة منتصف الفصل', subject: 'التاريخ', score: 27, outOf: 30 },
  { id: 'exam-4', studentId: 'demo-1004', title: 'اختبار الجبر', subject: 'الرياضيات', score: 14, outOf: 20 },
];

const sections: { id: DemoSection; label: string; icon: typeof Home }[] = [
  { id: 'overview', label: 'الرئيسية', icon: Home },
  { id: 'students', label: 'الطلاب', icon: Users },
  { id: 'attendance', label: 'الحضور', icon: CalendarCheck },
  { id: 'subscriptions', label: 'الاشتراكات', icon: Wallet },
  { id: 'exams', label: 'الامتحانات', icon: ClipboardList },
];

export default function DemoDashboardPage() {
  const [section, setSection] = useState<DemoSection>('overview');
  const [search, setSearch] = useState('');
  const [attendance, setAttendance] = useState<Record<string, AttendanceStatus>>(
    () => Object.fromEntries(demoAttendance.map((record) => [record.id, record.status])),
  );
  const [paidSubscriptions, setPaidSubscriptions] = useState<Record<string, boolean>>(
    () => Object.fromEntries(demoSubscriptions.map((subscription) => [subscription.id, subscription.paid])),
  );
  const [notice, setNotice] = useState('');

  const studentsById = useMemo(() => new Map(demoStudents.map((student) => [student.id, student])), []);
  const presentCount = Object.values(attendance).filter((status) => status === 'حاضر').length;
  const remainingTotal = demoSubscriptions.reduce(
    (total, subscription) => total + (paidSubscriptions[subscription.id] ? 0 : subscription.amount),
    0,
  );
  const filteredStudents = demoStudents.filter((student) =>
    `${student.name} ${student.number} ${student.level} ${student.subjects.join(' ')}`.includes(search.trim()),
  );

  const changeAttendance = (id: string) => {
    setAttendance((current) => ({ ...current, [id]: current[id] === 'حاضر' ? 'غائب' : 'حاضر' }));
    setNotice('اتغيّرت الحالة في العرض التجريبي بس؛ مفيش بيانات حقيقية اتعدّلت.');
  };

  const markSubscriptionPaid = (id: string) => {
    setPaidSubscriptions((current) => ({ ...current, [id]: true }));
    setNotice('اتسجلت الدفعة في العرض التجريبي بس؛ مفيش بيانات حقيقية اتعدّلت.');
  };

  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-4 overflow-x-hidden py-1 sm:space-y-5">
      <div role="note" className="flex min-w-0 items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <p className="min-w-0 leading-6">
          <strong>عرض تجريبي ببيانات وهمية.</strong> تقدر تستكشف الأقسام وتجرب تسجيل الحضور والدفعات؛ التغييرات مؤقتة هنا ومش بتوصل لأي قاعدة بيانات.
        </p>
      </div>

      <header className="flex min-w-0 flex-col gap-4 rounded-3xl bg-gradient-to-l from-blue-800 via-blue-700 to-indigo-800 p-4 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-blue-50">لوحة المعلم التجريبية</span>
          <h1 className="mt-3 break-words text-2xl font-extrabold sm:text-3xl">أهلاً يا أستاذة منى</h1>
          <p className="mt-1 text-sm leading-6 text-blue-100">نموذج مبسّط لمتابعة الطلاب والحضور والاشتراكات والدرجات.</p>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex">
          <Link href="/landing" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-3 text-sm font-bold text-blue-800 transition-colors hover:bg-blue-50">
            <ArrowLeft className="h-4 w-4" />
            صفحة طلّابي
          </Link>
          <Link href="/login" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/40 bg-blue-950/20 px-3 text-sm font-bold text-white transition-colors hover:bg-blue-950/35">
            تسجيل الدخول
          </Link>
        </div>
      </header>

      <nav aria-label="أقسام العرض التجريبي" className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {sections.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={section === id}
            onClick={() => { setSection(id); setNotice(''); }}
            className={`inline-flex min-h-11 min-w-0 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold transition-colors ${
              section === id
                ? 'border-blue-700 bg-blue-700 text-white shadow-sm'
                : 'border-gray-200 bg-white text-gray-700 hover:bg-blue-50 hover:text-blue-800'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{label}</span>
          </button>
        ))}
      </nav>

      {notice && <p role="status" className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm leading-6 text-blue-900">{notice}</p>}

      {section === 'overview' && (
        <section aria-labelledby="overview-title" className="space-y-4">
          <h2 id="overview-title" className="text-lg font-extrabold text-gray-900">ملخص اليوم</h2>
          <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
            <SummaryCard icon={Users} label="الطلاب النشطون" value={formatNumber(demoStudents.length)} tone="blue" />
            <SummaryCard icon={CalendarCheck} label="حاضرون اليوم" value={formatNumber(presentCount)} tone="emerald" />
            <SummaryCard icon={Wallet} label="مبالغ متبقية" value={formatEGP(remainingTotal)} tone="amber" />
            <SummaryCard icon={BookOpen} label="المواد" value={formatNumber(new Set(demoStudents.flatMap((student) => student.subjects)).size)} tone="violet" />
          </div>
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold text-gray-900">آخر الحضور</h3>
                <button type="button" onClick={() => setSection('attendance')} className="min-h-11 rounded-lg px-3 text-sm font-bold text-blue-700 hover:bg-blue-50">عرض الحضور</button>
              </div>
              <div className="mt-2 divide-y divide-gray-100">
                {demoAttendance.slice(0, 3).map((record) => {
                  const student = studentsById.get(record.studentId);
                  return <div key={record.id} className="flex min-w-0 items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0"><p className="break-words font-semibold text-gray-900">{student?.name}</p><p className="text-xs text-gray-500">{record.subject} · <bdi dir="ltr">{record.date}</bdi></p></div>
                    <StatusBadge status={attendance[record.id]} />
                  </div>;
                })}
              </div>
            </section>
            <section className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-bold text-gray-900">اشتراكات محتاجة متابعة</h3>
                <button type="button" onClick={() => setSection('subscriptions')} className="min-h-11 rounded-lg px-3 text-sm font-bold text-blue-700 hover:bg-blue-50">عرض الاشتراكات</button>
              </div>
              <div className="mt-2 divide-y divide-gray-100">
                {demoSubscriptions.filter((subscription) => !paidSubscriptions[subscription.id]).slice(0, 3).map((subscription) => (
                  <div key={subscription.id} className="flex min-w-0 items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0"><p className="break-words font-semibold text-gray-900">{studentsById.get(subscription.studentId)?.name}</p><p className="text-xs text-gray-500">اشتراك {subscription.mode} · <bdi dir="ltr">{subscription.month}</bdi></p></div>
                    <bdi dir="ltr" className="shrink-0 font-mono font-bold text-amber-700">{formatEGP(subscription.amount)}</bdi>
                  </div>
                ))}
                {demoSubscriptions.every((subscription) => paidSubscriptions[subscription.id]) && <p className="py-3 text-sm text-gray-500">مفيش مبالغ متبقية في البيانات التجريبية.</p>}
              </div>
            </section>
          </div>
        </section>
      )}

      {section === 'students' && (
        <section aria-labelledby="students-title" className="space-y-3">
          <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div><h2 id="students-title" className="text-lg font-extrabold text-gray-900">طلاب المركز</h2><p className="mt-1 text-sm text-gray-500">{formatNumber(filteredStudents.length)} طلاب في العرض</p></div>
            <label className="relative block min-w-0 sm:w-80">
              <span className="sr-only">دوّر على طالب</span>
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="دوّر بالاسم أو رقم الطالب" className="min-h-11 w-full min-w-0 rounded-xl border border-gray-200 bg-white py-2 pr-9 pl-3 text-sm outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </label>
          </div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            {filteredStudents.map((student) => (
              <article key={student.id} className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0"><h3 className="break-words font-bold text-gray-900">{student.name}</h3><p dir="ltr" className="mt-1 text-left font-mono text-xs text-gray-500">{student.number}</p></div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">نشط</span>
                </div>
                <p className="mt-3 text-sm text-gray-600">{student.level}</p>
                <div className="mt-2 flex min-w-0 flex-wrap gap-1.5">{student.subjects.map((subject) => <span key={subject} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">{subject}</span>)}</div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-sm">
                  <span className="text-gray-500">{student.mode}</span>
                  <span className={student.remaining ? 'font-mono font-bold text-amber-700' : 'font-mono font-bold text-emerald-700'}>{formatEGP(student.remaining)}</span>
                </div>
              </article>
            ))}
            {!filteredStudents.length && <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500">مفيش طلاب مطابقين للبحث.</p>}
          </div>
        </section>
      )}

      {section === 'attendance' && (
        <section aria-labelledby="attendance-title" className="space-y-3">
          <div><h2 id="attendance-title" className="text-lg font-extrabold text-gray-900">الحضور والغياب</h2><p className="mt-1 text-sm text-gray-500">جرّب تغيير الحالة؛ التغيير محلي ومؤقت.</p></div>
          <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white px-4">
            {demoAttendance.map((record) => (
              <div key={record.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0"><p className="break-words font-bold text-gray-900">{studentsById.get(record.studentId)?.name}</p><p className="text-sm text-gray-500">{record.subject} · <bdi dir="ltr">{record.date}</bdi></p></div>
                <div className="flex shrink-0 items-center gap-2"><StatusBadge status={attendance[record.id]} /><button type="button" onClick={() => changeAttendance(record.id)} className="min-h-11 rounded-xl border border-blue-200 bg-white px-3 text-xs font-bold text-blue-800 hover:bg-blue-50">{attendance[record.id] === 'حاضر' ? 'غيّر الحالة' : 'سجّل حضور تجريبي'}</button></div>
              </div>
            ))}
          </div>
        </section>
      )}

      {section === 'subscriptions' && (
        <section aria-labelledby="subscriptions-title" className="space-y-3">
          <div><h2 id="subscriptions-title" className="text-lg font-extrabold text-gray-900">الاشتراكات والمبالغ المتبقية</h2><p className="mt-1 text-sm text-gray-500">الشهر الحالي في بيانات العرض: <bdi dir="ltr" className="font-mono">2026-12</bdi></p></div>
          <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white px-4">
            {demoSubscriptions.map((subscription) => (
              <div key={subscription.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0"><p className="break-words font-bold text-gray-900">{studentsById.get(subscription.studentId)?.name}</p><p className="text-sm text-gray-500">اشتراك {subscription.mode} · <bdi dir="ltr">{subscription.month}</bdi></p></div>
                <div className="flex shrink-0 items-center gap-3"><bdi dir="ltr" className="font-mono font-bold text-gray-900">{formatEGP(subscription.amount)}</bdi>{paidSubscriptions[subscription.id] ? <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-emerald-50 px-3 text-xs font-bold text-emerald-700"><Check className="h-3.5 w-3.5" />مدفوع</span> : <button type="button" onClick={() => markSubscriptionPaid(subscription.id)} className="min-h-11 rounded-xl bg-blue-700 px-3 text-xs font-bold text-white hover:bg-blue-800">سجّل دفعة تجريبية</button>}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {section === 'exams' && (
        <section aria-labelledby="exams-title" className="space-y-3">
          <div><h2 id="exams-title" className="text-lg font-extrabold text-gray-900">الامتحانات والدرجات</h2><p className="mt-1 text-sm text-gray-500">نماذج درجات لطلاب ومواد مختلفة.</p></div>
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            {demoExams.map((exam) => (
              <article key={exam.id} className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
                <div className="flex min-w-0 items-start justify-between gap-3"><div className="min-w-0"><h3 className="break-words font-bold text-gray-900">{exam.title}</h3><p className="mt-1 text-sm text-gray-500">{exam.subject}</p></div><span className="shrink-0 rounded-full bg-violet-50 px-2.5 py-1 text-xs font-bold text-violet-700">درجة مسجلة</span></div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-gray-100 pt-3 text-sm"><span className="min-w-0 break-words text-gray-600">{studentsById.get(exam.studentId)?.name}</span><bdi dir="ltr" className="shrink-0 font-mono font-bold text-gray-900">{formatNumber(exam.score)} / {formatNumber(exam.outOf)}</bdi></div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function SummaryCard({ icon: Icon, label, value, tone }: { icon: typeof Home; label: string; value: string; tone: 'blue' | 'emerald' | 'amber' | 'violet' }) {
  const tones = {
    blue: 'bg-blue-50 text-blue-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    violet: 'bg-violet-50 text-violet-700',
  };

  return (
    <article className="min-w-0 rounded-2xl border border-gray-200 bg-white p-3 sm:p-4">
      <div className="flex min-w-0 items-start gap-2">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-4 w-4" /></span>
        <div className="min-w-0"><p className="text-xs leading-5 text-gray-500">{label}</p><p dir="auto" className="mt-1 break-words font-mono text-base font-extrabold text-gray-900 sm:text-lg">{value}</p></div>
      </div>
    </article>
  );
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  return <span className={`inline-flex min-h-8 shrink-0 items-center rounded-full px-3 text-xs font-bold ${status === 'حاضر' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>{status}</span>;
}

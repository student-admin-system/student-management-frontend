import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarCheck,
  ClipboardList,
  MessageCircle,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { formatEGP, formatNumber } from '@/lib/format';

const WHATSAPP_URL = 'https://wa.me/201285279824';
const WHATSAPP_NUMBER = '01285279824';

const steps = [
  {
    number: '1',
    title: 'سجّل الطلاب',
    description:
      'أضف الطالب ببياناته ومستواه والمواد اللي مسجل فيها، ودوّر عليه بسهولة بالاسم أو الرقم أو الموبايل.',
  },
  {
    number: '2',
    title: 'سجّل الحضور والاشتراكات',
    description:
      'سجّل حضور وغياب كل حصة بالمادة والمستوى، وسجّل الدفعات والاشتراكات واعرف المبلغ المتبقي على كل طالب.',
  },
  {
    number: '3',
    title: 'سجّل الدرجات وتابع ولي الأمر',
    description:
      'سجّل درجات الامتحانات لكل طالب وتابع مستواه أول بأول. ومن رابطه الخاص، ولي الأمر يقدر يشوف حضور ابنه وغيابه، نتائج امتحاناته، والمبلغ المتبقي عليه.',
  },
];

const roles = [
  {
    icon: Users,
    title: 'للمعلم وإدارة المركز',
    description:
      'تابع الطلاب والمستويات والمواد، وسجّل الحضور والغياب، وارصد الامتحانات والدرجات. وشوف الدخل الشهري والتحصيلات والمبالغ المتبقية والمديونيات — كل ده من شاشة واحدة.',
  },
  {
    icon: ClipboardList,
    title: 'للمساعدين',
    description:
      'سجّل الحضور والغياب، وسجّل المدفوعات في سجل المدفوعات، وتابع الطلاب اللي لسه عليهم مبالغ متبقية — بصلاحيات واضحة تساعدك تخلّص شغل اليوم بسرعة.',
  },
  {
    icon: UserCheck,
    title: 'لولي الأمر',
    description:
      'رابط متابعة خاص بمركزك؛ ولي الأمر يكتب رقم الموبايل المسجل ويختار الشهر، فيشوف حضور ابنه وغيابه، نتائج امتحاناته، ويعرف لو فاضل عليه أي مبلغ — من غير ما يشوف بيانات باقي الطلاب.',
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-14 sm:space-y-20">
      <header className="-mt-6 sticky top-0 z-30 -mx-4 flex min-w-0 items-center justify-between gap-3 border-b border-gray-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Link href="/landing" className="flex min-w-0 shrink-0 items-center" aria-label="طلّابي — الصفحة الرئيسية">
          <Image
            src="/Tollabi.png"
            alt="شعار طلّابي"
            width={1274}
            height={678}
            priority
            className="h-9 w-auto max-w-[112px] object-contain sm:h-10 sm:max-w-[138px]"
          />
        </Link>

        <nav aria-label="روابط صفحة طلّابي" className="hidden items-center gap-6 md:flex">
          <a
            href="#workflow"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-gray-600 transition-colors hover:text-blue-700"
          >
            كيف يعمل
          </a>
          <a
            href="#features"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-gray-600 transition-colors hover:text-blue-700"
          >
            المميزات
          </a>
          <a
            href="#contact"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-gray-600 transition-colors hover:text-blue-700"
          >
            تواصل معنا
          </a>
        </nav>

        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <Link
            href="/login"
            className="hidden min-h-11 items-center justify-center rounded-xl border border-gray-200 bg-white px-3 text-sm font-bold text-gray-700 transition-colors hover:border-blue-200 hover:text-blue-700 sm:inline-flex"
          >
            تسجيل الدخول
          </Link>
          <Link
            href="/demo"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-3 text-sm font-bold text-white transition-colors hover:bg-blue-800 sm:px-4"
          >
            جرّب بنفسك
          </Link>
        </div>
      </header>

      <section
        aria-labelledby="hero-title"
        className="grid min-w-0 items-center gap-8 pb-1 pt-1 sm:gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:pb-8 lg:pt-8"
      >
        <div className="min-w-0 text-center lg:text-right">
          <p className="flex items-center justify-center gap-2 text-xs font-extrabold text-blue-700 lg:justify-start">
            <span className="h-0.5 w-6 rounded-full bg-blue-600" aria-hidden="true" />
            للمعلمين والمراكز التعليمية والمساعدين
          </p>

          <h1
            id="hero-title"
            className="mt-4 text-4xl font-extrabold leading-[1.3] text-gray-900 sm:text-5xl lg:text-6xl"
          >
            إدارة طلابك{' '}
            <span className="block text-blue-700">في مكان واحد</span>
          </h1>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-600 sm:text-base lg:mx-0 lg:text-lg lg:leading-8">
            من تسجيل الطالب وحضوره وغيابه، لاشتراكاته ومدفوعاته والمبلغ المتبقي، لامتحاناته ودرجاته — وكمان ولي
            الأمر يتابع حضور ابنه ونتائجه ومستواه. كله في طلّابي.
          </p>

          <div className="mt-6 flex min-w-0 flex-col items-stretch justify-center gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:justify-start">
            <Link
              href="/demo"
              className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <CalendarCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              جرّب النسخة التجريبية
            </Link>

            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-emerald-600/30 bg-white px-4 py-3 text-sm font-bold text-emerald-800 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="min-w-0">اطلب تفاصيل أو حساب تجريبي على واتساب</span>
              <bdi dir="ltr" className="shrink-0 font-mono text-xs font-bold sm:text-sm">
                {WHATSAPP_NUMBER}
              </bdi>
            </a>
          </div>

          <div className="mt-4 flex min-w-0 flex-col items-center justify-center gap-1 text-sm sm:flex-row sm:gap-4 lg:justify-start">
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center gap-1.5 font-bold text-blue-700 transition-colors hover:text-blue-900"
            >
              عندك حساب؟ سجّل الدخول
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
            <span className="text-xs leading-5 text-gray-500">
              النسخة التجريبية من غير تسجيل · للتفاصيل أو التجربة بحساب كلّمنا على واتساب.
            </span>
          </div>
        </div>

        <aside aria-label="معاينة مبسطة من داخل طلّابي" className="mx-auto w-full min-w-0 max-w-md lg:mx-0 lg:max-w-none">
          <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg shadow-slate-900/10 sm:p-5">
            <div className="flex min-w-0 items-start">
              <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-gray-900">متابعات اليوم</p>
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700">
                    مثال من طلابي
                  </span>
                </div>
                <p className="mt-1 text-xs text-gray-500">نظرة سريعة من داخل طلّابي</p>
              </div>
            </div>

            <div className="mt-3 divide-y divide-gray-100">
              <div className="flex min-w-0 items-start gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
                  <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 break-words text-sm font-bold text-gray-900">سلمى محمود إبراهيم</p>
                    <span className="shrink-0 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                      غياب متكرر
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    حضرت {formatNumber(8)} من {formatNumber(12)} حصة هذا الشهر
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-gray-100" aria-hidden="true">
                    <div className="h-full w-2/3 rounded-full bg-rose-500" />
                  </div>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 break-words text-sm font-bold text-gray-900">عمر محمد علي</p>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                      اشتراك مستحق
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    شهر <bdi dir="ltr" className="font-mono">2026-12</bdi> · متبقي{' '}
                    <bdi dir="ltr" className="font-mono font-bold text-amber-700">{formatEGP(600)}</bdi>
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-3 py-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                  <ClipboardList className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 break-words text-sm font-bold text-gray-900">مريم أحمد حسن</p>
                    <span className="shrink-0 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-bold text-violet-700">
                      درجة جديدة
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-5 text-gray-500">
                    اختبار اللغة العربية ·{' '}
                    <bdi dir="ltr" className="font-mono font-bold text-gray-800">
                      {formatNumber(18)} / {formatNumber(20)}
                    </bdi>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-2 flex min-w-0 items-start gap-2.5 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-gray-600">
              <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
              <p className="min-w-0">
                ولي الأمر بيشوف حضور ابنه ودرجاته والمبلغ المتبقي من رابط المركز، من غير بيانات باقي الطلاب.
              </p>
            </div>
          </div>
        </aside>
      </section>

      <section id="workflow" aria-labelledby="workflow-title" className="scroll-mt-6 border-t border-gray-200 pt-10 sm:pt-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="flex items-center justify-center gap-2 text-xs font-extrabold text-blue-700">
            <span className="h-0.5 w-6 rounded-full bg-blue-600" aria-hidden="true" />
            كيف يعمل
          </p>
          <h2
            id="workflow-title"
            className="mt-3 text-3xl font-extrabold leading-snug text-gray-900 sm:text-4xl lg:text-[2.75rem]"
          >
            من أول طالب لأول متابعة
          </h2>
          <p className="mt-3 text-sm leading-7 text-gray-600 sm:text-base">
            تلات خطوات بسيطة تنظم بيها يومك الدراسي من أول تسجيل الطالب لحد متابعة ولي الأمر.
          </p>
        </div>

        <ol className="mt-8 grid min-w-0 gap-6 sm:mt-10 sm:grid-cols-3 sm:gap-6">
          {steps.map((step) => (
            <li key={step.number} className="flex min-w-0 items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">
                {step.number}
              </span>
              <div className="min-w-0">
                <h3 className="font-extrabold text-gray-900">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-gray-600">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="features" aria-labelledby="features-title" className="scroll-mt-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="flex items-center justify-center gap-2 text-xs font-extrabold text-blue-700">
            <span className="h-0.5 w-6 rounded-full bg-blue-600" aria-hidden="true" />
            المميزات
          </p>
          <h2
            id="features-title"
            className="mt-3 text-3xl font-extrabold leading-snug text-gray-900 sm:text-4xl lg:text-[2.75rem]"
          >
            إيه اللي يبقى واضح قدامك بعد كل حصة؟
          </h2>
          <p className="mt-3 text-sm leading-7 text-gray-600 sm:text-base">
            نظام واحد يخدم المعلم وإدارة المركز والمساعدين وولي الأمر — وكل واحد يشوف اللي يخصه.
          </p>
        </div>

        <div className="mt-8 grid min-w-0 gap-4 sm:mt-10 sm:grid-cols-3">
          {roles.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="min-w-0 rounded-2xl border border-gray-200 border-t-[3px] border-t-blue-700 bg-white p-5 shadow-xs sm:p-6"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-extrabold text-gray-900">{title}</h3>
              <p className="mt-1.5 text-sm leading-7 text-gray-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="contact" aria-labelledby="cta-title" className="scroll-mt-6">
        <div className="relative mx-auto min-w-0 max-w-4xl overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-slate-50 px-5 py-12 text-center shadow-sm sm:px-8 sm:py-16">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full border border-blue-100"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 -right-16 h-64 w-64 rounded-full border border-blue-100"
          />

          <div className="relative mx-auto max-w-2xl">
            <p className="flex items-center justify-center gap-2 text-xs font-extrabold text-blue-700">
              <span className="h-0.5 w-6 rounded-full bg-blue-600" aria-hidden="true" />
              ابدأ مع طلّابي
            </p>

            <h2
              id="cta-title"
              className="mt-3 text-3xl font-extrabold leading-snug text-gray-900 sm:text-4xl lg:text-5xl"
            >
              جاهز تنظّم شغل الطلبة من أول يوم؟
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-gray-600 sm:text-base">
              جرّب النسخة التجريبية على طول، أو كلّمنا على واتساب لو حابب تعرف تفاصيل أكتر أو تطلب حساب تجريبي تجرّب بيه مع طلابك.
            </p>

            <div className="mt-6 flex min-w-0 flex-col items-stretch justify-center gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                href="/demo"
                className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white shadow-xs transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                <CalendarCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                جرّب النسخة التجريبية
              </Link>

              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-emerald-600/30 bg-white px-4 py-3 text-sm font-bold text-emerald-800 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0">اطلب تفاصيل أو حساب تجريبي على واتساب</span>
                <bdi dir="ltr" className="shrink-0 font-mono text-xs font-bold sm:text-sm">
                  {WHATSAPP_NUMBER}
                </bdi>
              </a>
            </div>

            <Link
              href="/login"
              className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-blue-700 transition-colors hover:text-blue-900"
            >
              عندك حساب؟ سجّل الدخول
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="min-w-0 border-t border-gray-200 pb-2 pt-6">
        <div className="flex min-w-0 flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-right">
          <div className="min-w-0">
            <Link href="/landing" className="inline-flex min-h-11 items-center" aria-label="طلّابي — الصفحة الرئيسية">
              <Image
                src="/Tollabi.png"
                alt="شعار طلّابي"
                width={1274}
                height={678}
                className="h-8 w-auto max-w-[105px] object-contain"
              />
            </Link>
            <p className="mt-1 text-xs leading-5 text-gray-500">
              طلّابي — إدارة الطلاب والحضور والاشتراكات والامتحانات.
            </p>
          </div>

          <nav aria-label="روابط الفوتر" className="flex min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-1">
            <Link
              href="/demo"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-gray-600 transition-colors hover:text-blue-700"
            >
              النسخة التجريبية
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-gray-600 transition-colors hover:text-blue-700"
            >
              تسجيل الدخول
            </Link>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-gray-600 transition-colors hover:text-emerald-700"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              واتساب
              <bdi dir="ltr" className="font-mono text-xs font-bold">
                {WHATSAPP_NUMBER}
              </bdi>
            </a>
          </nav>
        </div>

        <p className="mt-4 text-center text-xs text-gray-400 sm:text-right">© 2026 طلّابي. كل الحقوق محفوظة.</p>
      </footer>
    </main>
  );
}

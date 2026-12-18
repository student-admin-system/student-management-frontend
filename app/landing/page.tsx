import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  MessageCircle,
  Users,
  Wallet,
} from 'lucide-react';

const audiences = ['للمعلمين', 'للمراكز والأكاديميات', 'لفِرق المدارس'];

const features = [
  {
    icon: Users,
    title: 'ملف الطالب',
    description: 'بيانات الطالب ومستواه ومواده في سجل واحد سهل البحث والمتابعة.',
    color: 'bg-blue-50 text-blue-700',
  },
  {
    icon: CalendarCheck,
    title: 'الحضور والاشتراكات',
    description: 'سجّل الحضور وتابع الاشتراك الشهري أو الحساب بالحصة من غير دفاتر متفرقة.',
    color: 'bg-emerald-50 text-emerald-700',
  },
  {
    icon: Wallet,
    title: 'المدفوعات والمبالغ',
    description: 'اعرف اللي اتدفع والمبالغ المتبقية، وراجع التحصيلات والتقارير المالية.',
    color: 'bg-amber-50 text-amber-700',
  },
  {
    icon: ClipboardList,
    title: 'الامتحانات ومتابعة ولي الأمر',
    description: 'سجّل الدرجات وخلي متابعة الحضور والنتائج أوضح لولي الأمر.',
    color: 'bg-violet-50 text-violet-700',
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto w-full min-w-0 max-w-6xl space-y-8 overflow-x-hidden py-2 sm:space-y-12">
      <section className="grid min-w-0 items-center gap-6 rounded-3xl bg-gradient-to-l from-blue-800 via-blue-700 to-indigo-800 p-5 text-white shadow-lg shadow-blue-900/10 sm:p-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(15rem,0.7fr)] lg:p-10">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-blue-50">
            <BookOpen className="h-4 w-4" />
            طلّابي — متابعة تعليمية من مكان واحد
          </div>
          <h1 className="mt-5 max-w-3xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
            وقت أقل في الدفاتر، ومتابعة أوضح لكل طالب
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-50 sm:text-base">
            طلّابي نظام عربي يساعدك تنظّم الطلاب والحضور والاشتراكات والمدفوعات والامتحانات، وتتابع يومك الدراسي بسهولة من الموبايل أو الكمبيوتر.
          </p>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="الفئات المناسبة للنظام">
            {audiences.map((audience) => (
              <span key={audience} className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
                {audience}
              </span>
            ))}
          </div>
          <div className="mt-7 grid min-w-0 gap-2 sm:grid-cols-2 lg:max-w-xl">
            <Link
              href="/demo"
              className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-blue-800 transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <CalendarCheck className="h-5 w-5 shrink-0" />
              جرّب الداشبورد التجريبي
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border border-white/40 bg-blue-950/20 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-blue-950/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              تسجيل الدخول
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <aside className="min-w-0 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm sm:p-5">
          <p className="text-sm font-bold text-blue-100">ليه طلّابي؟</p>
          <p className="mt-2 text-xl font-extrabold leading-8">
            عشان صورة الطالب وحسابه وحضوره يبقوا واضحين في مكان واحد.
          </p>
          <p className="mt-3 text-sm leading-6 text-blue-100">
            بدل الملفات والدفاتر المتفرقة، تابع التفاصيل اليومية وارجعلها وقت ما تحتاج.
          </p>
        </aside>
      </section>

      <section aria-labelledby="features-title" className="space-y-4">
        <div className="max-w-2xl">
          <h2 id="features-title" className="text-xl font-extrabold text-gray-900 sm:text-2xl">
            أدوات أساسية لشغل اليوم الدراسي
          </h2>
          <p className="mt-2 text-sm leading-6 text-gray-600">
            من تسجيل الطالب لحد متابعة ولي الأمر، كل خطوة منظمة وواضحة على شاشة الموبايل كمان.
          </p>
        </div>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description, color }) => (
            <article key={title} className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-5">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-bold text-gray-900">{title}</h3>
              <p className="mt-1 text-sm leading-6 text-gray-600">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold text-gray-900">حابب تشوف طلّابي عمليًا؟</h2>
          <p className="mt-1 text-sm leading-6 text-gray-600">ابدأ بالعرض التجريبي أو سجّل دخولك لو عندك حساب.</p>
        </div>
        <a
          href="https://wa.me/201285279824"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 min-w-0 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        >
          <MessageCircle className="h-5 w-5 shrink-0" />
          اسألنا على واتساب
          <bdi dir="ltr" className="font-mono">01285279824</bdi>
        </a>
      </section>
    </main>
  );
}

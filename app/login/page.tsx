'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Alert } from '@/components/Alert';
import { getArabicErrorMessage } from '@/lib/errors';
import {
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  Lock,
  MessageCircle,
  User,
  Users,
  Wallet,
} from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUsername = username.trim();
    if (!cleanUsername || !password) {
      setError('اكتب اسم المستخدم وكلمة المرور.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      await login(cleanUsername, password);
      router.push('/');
    } catch (err) {
      setError(getArabicErrorMessage(err, 'اسم المستخدم أو كلمة المرور غير صحيحة'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto w-full min-w-0 max-w-7xl space-y-6 overflow-x-hidden py-2 sm:space-y-8">
      <section className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,0.82fr)]">
        <div className="min-w-0 rounded-3xl border border-gray-200 bg-white p-5 shadow-xs sm:p-8">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800">
            <BookOpen className="h-4 w-4" />
            نظام عربي لإدارة شغل التعليم
          </div>
          <h1 className="mt-5 max-w-2xl text-3xl font-extrabold leading-tight text-gray-950 sm:text-4xl">
            طلّابي — كل متابعة الطالب في مكان واحد
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-gray-600">
            نظّم تسجيل الطلاب والحضور والاشتراكات والمدفوعات والامتحانات، وتابع تقدّم الطالب مع ولي أمره من الموبايل أو الكمبيوتر.
          </p>

          <div className="mt-5 flex flex-wrap gap-2" aria-label="الفئات المناسبة للنظام">
            {['للمعلمين', 'للمراكز والأكاديميات', 'لفِرق المدارس'].map((audience) => (
              <span
                key={audience}
                className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700"
              >
                {audience}
              </span>
            ))}
          </div>

          <div className="mt-6 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
            <a
              href="https://wa.me/201285279824"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-emerald-800"
            >
              <MessageCircle className="h-5 w-5 shrink-0" />
              <span>اسألنا على واتساب</span>
              <bdi dir="ltr" className="font-mono">01285279824</bdi>
            </a>
            <a
              href="#staff-login"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700 transition-colors hover:bg-gray-50"
            >
              دخول المعلمين والمساعدين
              <ArrowLeft className="h-4 w-4" />
            </a>
          </div>

          <p className="mt-6 border-t border-gray-100 pt-4 text-sm leading-6 text-gray-600">
            بدل الدفاتر والبيانات المتفرقة، يجمع طلّابي تفاصيل الطالب اليومية في سجل واضح يسهل الرجوع له ومشاركته مع ولي الأمر.
          </p>
        </div>

        <section
          id="staff-login"
          aria-labelledby="login-title"
          className="min-w-0 self-start rounded-3xl border border-gray-200 bg-white p-5 shadow-xs sm:p-7"
        >
          <div className="mb-5">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <User className="h-5 w-5" />
            </div>
            <h2 id="login-title" className="text-xl font-extrabold text-gray-900">
              دخول المعلمين والمساعدين
            </h2>
            <p className="mt-1 text-sm text-gray-500">سجّل دخولك بحسابك الحالي.</p>
          </div>

          {error && (
            <Alert
              type="error"
              message={error}
              onClose={() => setError(null)}
            />
          )}

          <form className="mt-5 space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="username"
                className="mb-1 block text-sm font-semibold text-gray-700"
              >
                اسم المستخدم
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400">
                  <User className="h-5 w-5" />
                </div>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  dir="ltr"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="block min-h-12 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 py-3 pl-4 pr-11 text-left text-base text-gray-900 outline-hidden transition-all focus:border-transparent focus:bg-white focus:ring-2 focus:ring-blue-600"
                  placeholder="اسم المستخدم"
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-sm font-semibold text-gray-700"
              >
                كلمة المرور
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  dir="ltr"
                  className="block min-h-12 w-full min-w-0 rounded-xl border border-gray-200 bg-gray-50 py-3 pl-4 pr-11 text-left text-base text-gray-900 outline-hidden transition-all focus:border-transparent focus:bg-white focus:ring-2 focus:ring-blue-600"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-transparent bg-blue-700 px-4 py-3.5 text-base font-bold text-white shadow-sm transition-colors hover:bg-blue-800 focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  جاري تسجيل الدخول...
                </span>
              ) : (
                'دخول'
              )}
            </button>
          </form>
        </section>
      </section>

      <section aria-labelledby="features-title" className="min-w-0 space-y-4">
        <div>
          <h2 id="features-title" className="text-xl font-extrabold text-gray-900 sm:text-2xl">
            شغل يومك الدراسي — من غير تشتّت
          </h2>
          <p className="mt-1 text-sm leading-6 text-gray-600">
            أدوات أساسية تساعدك تتابع رحلة الطالب من أول تسجيله لحد متابعة ولي أمره.
          </p>
        </div>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
            <Users className="h-5 w-5 text-blue-700" />
            <h3 className="mt-3 font-bold text-gray-900">ملف الطالب</h3>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              بياناته ومستواه ومواده في سجل واحد سهل البحث.
            </p>
          </article>
          <article className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
            <CalendarCheck className="h-5 w-5 text-emerald-700" />
            <h3 className="mt-3 font-bold text-gray-900">الحضور والاشتراكات</h3>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              سجّل الحضور وتابع الاشتراك الشهري أو الحساب بالحصة.
            </p>
          </article>
          <article className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
            <Wallet className="h-5 w-5 text-amber-700" />
            <h3 className="mt-3 font-bold text-gray-900">المدفوعات والتقارير</h3>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              سجّل المدفوعات وراجع المبالغ المستحقة والتحصيلات.
            </p>
          </article>
          <article className="min-w-0 rounded-2xl border border-gray-200 bg-white p-4">
            <ClipboardList className="h-5 w-5 text-purple-700" />
            <h3 className="mt-3 font-bold text-gray-900">الامتحانات ومتابعة ولي الأمر</h3>
            <p className="mt-1 text-sm leading-6 text-gray-600">
              سجّل الدرجات ووفّر لولي الأمر متابعة واضحة للحضور والنتائج.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
}

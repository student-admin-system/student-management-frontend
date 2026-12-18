'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Alert } from '@/components/Alert';
import { getArabicErrorMessage } from '@/lib/errors';
import { BookOpen, Lock, User } from 'lucide-react';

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
    <main className="mx-auto flex min-h-[calc(100dvh-8rem)] w-full min-w-0 max-w-md items-center justify-center overflow-x-hidden py-4">
      <section aria-labelledby="login-title" className="w-full min-w-0 rounded-3xl border border-gray-200 bg-white p-5 shadow-xs sm:p-7">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
            <BookOpen className="h-6 w-6" />
          </div>
          <p className="text-sm font-bold text-blue-700">طلّابي</p>
          <h1 id="login-title" className="mt-1 text-2xl font-extrabold text-gray-900">
            دخول المعلمين والمساعدين
          </h1>
          <p className="mt-2 text-sm text-gray-500">سجّل دخولك بحسابك الحالي.</p>
        </div>

        {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="username" className="mb-1 block text-sm font-semibold text-gray-700">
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
            <label htmlFor="password" className="mb-1 block text-sm font-semibold text-gray-700">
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
    </main>
  );
}

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Alert } from '@/components/Alert';
import { getArabicErrorMessage } from '@/lib/errors';
import { Lock, User, BookOpen } from 'lucide-react';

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
    <div className="min-h-[80vh] flex items-center justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md min-w-0 space-y-6 rounded-3xl border border-gray-100 bg-white p-5 shadow-xl sm:space-y-8 sm:p-8">
        <div className="text-center">
          <div className="mx-auto w-14 h-14 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20 mb-4">
            <BookOpen className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            تسجيل الدخول
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            سجّل دخولك بحساب المعلم أو المساعد.
          </p>
        </div>

        {error && (
          <Alert
            type="error"
            message={error}
            onClose={() => setError(null)}
          />
        )}

        <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                اسم المستخدم
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-gray-400">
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
                  className="block min-h-12 w-full min-w-0 pr-11 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-left text-gray-900 text-base focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all outline-hidden"
                  placeholder="اسم المستخدم"
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                كلمة المرور
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-gray-400">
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
                  className="block min-h-12 w-full min-w-0 pr-11 pl-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-left text-gray-900 text-base focus:bg-white focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all outline-hidden"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-12 w-full flex justify-center items-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg shadow-blue-500/25 text-base font-bold text-white bg-blue-600 hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  جاري تسجيل الدخول...
                </span>
              ) : (
                'دخول'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

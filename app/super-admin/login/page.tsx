'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePlatformAuth } from '@/lib/platform-auth';

export default function SuperAdminLoginPage() {
  const { login } = usePlatformAuth(); const router = useRouter();
  const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); setBusy(true); setError(''); try { await login(username, password); router.replace('/super-admin'); } catch { setError('اسم المستخدم أو كلمة المرور غير صحيحة'); } finally { setBusy(false); } }
  return <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-4"><form onSubmit={submit} className="w-full space-y-5 rounded-3xl border bg-white p-8 shadow-xl">
    <div><p className="text-sm font-bold text-blue-700">طلّابي • إدارة المنصة</p><h1 className="mt-2 text-2xl font-extrabold">دخول مدير المنصة</h1><p className="mt-2 text-sm text-gray-500">هذه بوابة مستقلة عن حسابات المعلمين.</p></div>
    {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
    <label className="block text-sm font-semibold">اسم المستخدم<input required autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)} className="mt-1 w-full rounded-xl border p-3" /></label>
    <label className="block text-sm font-semibold">كلمة المرور<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-1 w-full rounded-xl border p-3" /></label>
    <button disabled={busy} className="w-full rounded-xl bg-blue-700 p-3 font-bold text-white disabled:opacity-50">{busy?'جارٍ تسجيل الدخول...':'دخول'}</button>
  </form></div>;
}

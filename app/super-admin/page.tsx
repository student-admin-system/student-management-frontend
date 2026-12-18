'use client';

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePlatformAuth } from '@/lib/platform-auth';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import { LayoutDashboard } from 'lucide-react';

type User = { id: string; name: string; username: string; role: string; isActive: boolean; createdAt: string };
type Tenant = { id: string; name: string; slug: string; isActive: boolean; createdAt: string; owner: User | null; staffCount: number; activeStudentCount: number; totalStudentCount: number };
type PageData = { data: Tenant[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } };
const inputClass = 'mt-1 min-h-11 w-full min-w-0 max-w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-hidden transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
const buttonClass = 'inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-bold transition-colors focus:outline-hidden focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50';
const arabicLatin: Record<string, string> = { 'ا':'a','أ':'a','إ':'i','آ':'a','ء':'','ؤ':'w','ئ':'y','ب':'b','ت':'t','ث':'th','ج':'j','ح':'h','خ':'kh','د':'d','ذ':'dh','ر':'r','ز':'z','س':'s','ش':'sh','ص':'s','ض':'d','ط':'t','ظ':'z','ع':'a','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'h','و':'w','ي':'y','ى':'a' };
const suggestSlug = (value: string) => [...value.trim().toLowerCase().normalize('NFKD')].map(char => arabicLatin[char] ?? char).join('').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

export default function SuperAdminDashboard() {
  const { user, logout, request, updateSession } = usePlatformAuth();
  const [rows, setRows] = useState<Tenant[]>([]); const [page, setPage] = useState(1); const [totalPages, setTotalPages] = useState(1); const [total, setTotal] = useState(0);
  const [search, setSearch] = useState(''); const [status, setStatus] = useState('all'); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<'create'|'edit'|'delete'|'owner'|'profile'|null>(null); const [selected, setSelected] = useState<Tenant|null>(null); const [inspection, setInspection] = useState<any>(null); const [created, setCreated] = useState<any>(null);
  const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [slugTouched, setSlugTouched] = useState(false); const [username, setUsername] = useState(''); const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState('');
  const [profileName, setProfileName] = useState(''); const [profileUsername, setProfileUsername] = useState(''); const [profilePassword, setProfilePassword] = useState('');
  const inspectionRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async (nextPage = page) => {
    setBusy(true); setError('');
    try { const q = new URLSearchParams({ page: String(nextPage), pageSize: '20', status }); if (search.trim()) q.set('search', search.trim()); const data = await request<PageData>(`/tenants?${q}`); setRows(data.data); setTotal(data.pagination.total); setTotalPages(Math.max(1, data.pagination.totalPages)); setPage(nextPage); }
    catch (e) { setError(e instanceof Error ? e.message : 'تعذر تحميل قائمة الجهات'); }
    finally { setBusy(false); }
  }, [request, search, status]);
  useEffect(() => { void load(1); }, [search, status]);
  useEffect(() => {
    if (inspection) inspectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [inspection]);
  const parentUrl = useMemo(() => typeof window === 'undefined' ? '' : `${window.location.origin}/parent/${encodeURIComponent(slug)}`, [slug]);

  function startCreate() { setName(''); setSlug(''); setSlugTouched(false); setUsername(''); setPassword(''); setCreated(null); setModal('create'); }
  function startEdit(tenant: Tenant) { setSelected(tenant); setName(tenant.name); setModal('edit'); }
  function startOwner(tenant: Tenant) { setSelected(tenant); setUsername(tenant.owner?.username || ''); setPassword(''); setModal('owner'); }
  function startProfile() { setProfileName(user?.name || ''); setProfileUsername(user?.username || ''); setProfilePassword(''); setError(''); setModal('profile'); }
  async function createTenant(event: FormEvent) { event.preventDefault(); try { const result = await request<any>('/tenants', 'POST', { name, slug, username, password }); setCreated(result); await load(1); } catch(e) { setError(e instanceof Error ? e.message : 'تعذر إنشاء الجهة'); } }
  async function saveTenant(event: FormEvent) { event.preventDefault(); if (!selected) return; try { await request(`/tenants/${selected.id}`, 'PATCH', { name }); setModal(null); await load(); } catch(e) { setError(e instanceof Error ? e.message : 'تعذر حفظ التعديلات'); } }
  async function toggleActive(tenant: Tenant) { const next = !tenant.isActive; if (next || window.confirm(`سيتم إيقاف دخول جميع مستخدمي «${tenant.name}». هل تريد المتابعة؟`)) { try { await request(`/tenants/${tenant.id}`, 'PATCH', { isActive: next }); await load(); } catch(e) { setError(e instanceof Error ? e.message : 'تعذر تحديث الحالة'); } } }
  async function saveOwner(event: FormEvent) { event.preventDefault(); if (!selected) return; const changes: any = {}; if (username.trim() !== selected.owner?.username) changes.username = username.trim(); if (password) changes.password = password; if (!Object.keys(changes).length) return setModal(null); try { await request(`/tenants/${selected.id}/owner`, 'PATCH', changes); setModal(null); await load(); } catch(e) { setError(e instanceof Error ? e.message : 'تعذر تحديث بيانات المالك'); } }
  async function deleteTenant(event: FormEvent) { event.preventDefault(); if (!selected) return; try { await request(`/tenants/${selected.id}`, 'DELETE', { confirmation }); setModal(null); setConfirmation(''); setSelected(null); await load(1); } catch(e) { setError(e instanceof Error ? e.message : 'تعذر حذف الجهة'); } }
  async function inspect(tenant: Tenant) { setSelected(tenant); setInspection(null); setError(''); try { setInspection(await request(`/tenants/${tenant.id}`)); } catch(e) { setError(e instanceof Error ? e.message : 'تعذر تحميل التفاصيل'); } }
  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    const changes: { name?: string; username?: string; password?: string } = {};
    if (profileName.trim() !== user?.name) changes.name = profileName.trim();
    if (profileUsername.trim() !== user?.username) changes.username = profileUsername.trim();
    if (profilePassword) changes.password = profilePassword;
    if (!Object.keys(changes).length) return setModal(null);
    try {
      const session = await request<{ token: string; user: { id: string; username: string; name: string; role: 'SUPER_ADMIN' } }>('/me', 'PATCH', changes);
      updateSession(session.token, session.user);
      setProfilePassword('');
      setModal(null);
    } catch (e) { setError(e instanceof Error ? e.message : 'تعذر تحديث بيانات الحساب'); }
  }

  return <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 overflow-x-hidden px-3 py-4 sm:space-y-6 sm:px-6 sm:py-7">
    <header className="flex min-w-0 flex-col gap-4 rounded-3xl bg-gradient-to-l from-blue-700 via-blue-600 to-indigo-700 p-4 text-white shadow-lg shadow-blue-500/10 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="min-w-0">
        <span className="inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-blue-50">إدارة المنصة</span>
        <h1 className="mt-3 text-2xl font-extrabold text-white sm:text-3xl">لوحة مدير المنصة</h1>
        <p className="mt-1 text-sm leading-6 text-blue-100">أهلاً يا {user?.name}، من هنا تتابع حسابات الجهات التعليمية.</p>
      </div>
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:flex">
        <button onClick={startProfile} className={`${buttonClass} min-w-0 border border-white/50 bg-white text-blue-800 hover:bg-blue-50`}>إعدادات الحساب</button>
        <button onClick={logout} className={`${buttonClass} min-w-0 border border-white/25 bg-blue-950/20 text-white hover:bg-blue-950/35`}>خروج</button>
      </div>
    </header>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}<button className="mr-3 min-h-10 rounded-lg px-2 font-bold hover:bg-rose-100" onClick={()=>setError('')}>إغلاق</button></div>}
    <section className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <h2 className="text-xl font-extrabold text-gray-900">الجهات التعليمية</h2>
        <p className="mt-1 text-sm text-gray-500"><bdi dir="ltr" className="font-mono">{total}</bdi> جهة تعليمية</p>
      </div>
      <button onClick={startCreate} className={`${buttonClass} w-full bg-blue-700 text-white shadow-sm hover:bg-blue-800 sm:w-auto`}>إضافة جهة تعليمية</button>
    </section>
    <section className="grid min-w-0 gap-3 rounded-2xl border border-gray-200 bg-white p-3 shadow-xs sm:grid-cols-[minmax(0,1fr)_220px] sm:p-4">
      <label className="min-w-0 text-xs font-bold text-gray-700">دوّر باسم الجهة أو الرابط
        <input aria-label="بحث باسم الجهة أو الرابط" value={search} onChange={e=>setSearch(e.target.value)} placeholder="اكتب اسم الجهة أو الرابط المختصر" className={inputClass}/>
      </label>
      <label className="min-w-0 text-xs font-bold text-gray-700">حالة الجهة
        <select aria-label="حالة الجهة" value={status} onChange={e=>setStatus(e.target.value)} className={inputClass}><option value="all">كل الحالات</option><option value="active">نشطة</option><option value="inactive">متوقفة</option></select>
      </label>
    </section>
    <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs">
      <div className="hidden overflow-x-auto xl:block">
        <table className="w-full min-w-[1050px] text-right text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-xs font-bold text-gray-600">
            <tr>{['الجهة / رابط ولي الأمر','المالك','الحسابات','الطلاب النشطون','إجمالي الطلاب','الحالة','الإجراءات'].map(x=><th key={x} className="whitespace-nowrap px-4 py-3">{x}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map(t=><tr key={t.id} className="align-top transition hover:bg-slate-50/70">
              <td className="max-w-60 px-4 py-4"><div className="break-words font-bold text-gray-900">{t.name}</div><div dir="ltr" className="break-all text-right text-xs text-blue-700">{t.slug}</div></td>
              <td className="px-4 py-4">{t.owner?.name||'—'}<div className="text-xs text-gray-500">{t.owner?.username||'—'} {t.owner?.isActive?'':'(غير نشط)'}</div></td>
              <td className="px-4 py-4 font-mono tabular-nums">{t.staffCount}</td>
              <td className="px-4 py-4 font-mono tabular-nums">{t.activeStudentCount}</td>
              <td className="px-4 py-4 font-mono tabular-nums">{t.totalStudentCount}</td>
              <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${t.isActive?'bg-emerald-50 text-emerald-700':'bg-gray-100 text-gray-700'}`}>{t.isActive?'نشطة':'متوقفة'}</span></td>
              <td className="px-4 py-4"><div className="flex min-w-64 flex-wrap gap-1.5">
                <button className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1.5 font-semibold text-blue-700 transition hover:bg-blue-50" onClick={()=>void inspect(t)}><LayoutDashboard className="h-4 w-4" />دخول للداش بورد</button>
                <button className="min-h-10 rounded-lg px-2 py-1.5 font-semibold text-gray-700 transition hover:bg-gray-100" onClick={()=>startEdit(t)}>تعديل</button>
                <button className="min-h-10 rounded-lg px-2 py-1.5 font-semibold text-gray-700 transition hover:bg-gray-100" onClick={()=>startOwner(t)}>بيانات المالك</button>
                <button className={`min-h-10 rounded-lg px-2 py-1.5 font-semibold transition hover:bg-gray-100 ${t.isActive?'text-amber-700':'text-emerald-700'}`} onClick={()=>void toggleActive(t)}>{t.isActive?'إيقاف':'تفعيل'}</button>
                <button className="min-h-10 rounded-lg px-2 py-1.5 font-semibold text-rose-700 transition hover:bg-rose-50" onClick={()=>{setSelected(t);setConfirmation('');setModal('delete');}}>حذف</button>
              </div></td>
            </tr>)}
            {!rows.length&&<tr><td colSpan={7} className="p-4">
              {busy ? (
                <div role="status" aria-label="بنحمّل الجهات التعليمية..." className="space-y-3">
                  {Array.from({ length: 4 }, (_, row) => <div key={row} className="grid grid-cols-7 gap-4">{Array.from({ length: 7 }, (_, cell) => <SkeletonBlock key={cell} className="h-4 w-full" />)}</div>)}
                </div>
              ) : <p className="py-4 text-center text-sm text-gray-500">مفيش جهات مطابقة للبحث.</p>}
            </td></tr>}
          </tbody>
        </table>
      </div>
      <div className="divide-y divide-gray-100 xl:hidden">
        {rows.map(t=><article key={t.id} className="min-w-0 space-y-4 p-4 sm:p-5">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0"><h3 className="break-words font-extrabold text-gray-950">{t.name}</h3><p dir="ltr" className="mt-1 break-all text-right text-xs text-blue-700">{t.slug}</p></div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${t.isActive?'bg-emerald-50 text-emerald-700':'bg-gray-100 text-gray-700'}`}>{t.isActive?'نشطة':'متوقفة'}</span>
          </div>
          <div className="grid min-w-0 grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center">
            <div className="min-w-0"><div className="font-mono text-lg font-extrabold">{t.staffCount}</div><div className="text-[11px] text-gray-500">الحسابات</div></div>
            <div className="min-w-0"><div className="font-mono text-lg font-extrabold">{t.activeStudentCount}</div><div className="text-[11px] text-gray-500">طلاب نشطون</div></div>
            <div className="min-w-0"><div className="font-mono text-lg font-extrabold">{t.totalStudentCount}</div><div className="text-[11px] text-gray-500">كل الطلاب</div></div>
          </div>
          <div className="flex min-w-0 items-center justify-between gap-2 text-sm"><span className="shrink-0 text-gray-500">المالك</span><span className="min-w-0 break-all text-left font-semibold text-gray-800">{t.owner?.name||'—'}{t.owner?.username&&<span className="block text-xs font-normal text-gray-500">{t.owner.username}{t.owner.isActive?'':' (غير نشط)'}</span>}</span></div>
          <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
            <button className="inline-flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-xl border border-blue-100 bg-blue-50 px-2 text-xs font-bold text-blue-800 transition hover:bg-blue-100" onClick={()=>void inspect(t)}><LayoutDashboard className="h-4 w-4 shrink-0" /><span>دخول للداش بورد</span></button>
            <button className="min-h-11 rounded-xl border border-gray-200 bg-white px-2 text-sm font-bold text-gray-700 transition hover:bg-gray-50" onClick={()=>startEdit(t)}>تعديل الجهة</button>
            <button className="min-h-11 rounded-xl border border-gray-200 bg-white px-2 text-sm font-bold text-gray-700 transition hover:bg-gray-50" onClick={()=>startOwner(t)}>بيانات المالك</button>
            <button className={`min-h-11 rounded-xl border px-2 text-sm font-bold transition ${t.isActive?'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100':'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'}`} onClick={()=>void toggleActive(t)}>{t.isActive?'إيقاف الجهة':'تفعيل الجهة'}</button>
            <button className="min-h-11 rounded-xl border border-rose-200 bg-rose-50 px-2 text-sm font-bold text-rose-700 transition hover:bg-rose-100" onClick={()=>{setSelected(t);setConfirmation('');setModal('delete');}}>حذف نهائي</button>
          </div>
        </article>)}
        {!rows.length && (busy ? (
          <div role="status" aria-label="بنحمّل الجهات التعليمية..." className="space-y-3 p-4">
            {Array.from({ length: 3 }, (_, index) => <div key={index} className="space-y-3 rounded-xl border border-gray-100 p-4"><SkeletonBlock className="h-5 w-2/3" /><SkeletonBlock className="h-4 w-full" /><SkeletonBlock className="h-10 w-full" /></div>)}
          </div>
        ) : <p className="p-8 text-center text-sm text-gray-500">مفيش جهات مطابقة للبحث.</p>)}
      </div>
    </section>
    <nav aria-label="صفحات الجهات" className="flex flex-wrap items-center justify-center gap-3">
      <button disabled={page<=1} onClick={()=>void load(page-1)} className={`${buttonClass} border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40`}>اللي قبلها</button>
      <span className="text-sm text-gray-600">صفحة <bdi dir="ltr" className="font-mono">{page}</bdi> من <bdi dir="ltr" className="font-mono">{totalPages}</bdi></span>
      <button disabled={page>=totalPages} onClick={()=>void load(page+1)} className={`${buttonClass} border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40`}>اللي بعدها</button>
    </nav>

    {inspection && (
      <section ref={inspectionRef} className="min-w-0 scroll-mt-20 space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-xl font-extrabold text-gray-900">لوحة الجهة: {inspection.name}</h2>
            <p className="mt-1 text-sm text-gray-500">عرض إداري للقراءة فقط؛ مش بنفتح جلسة المعلم أو نغيّر بيانات الجهة.</p>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-2 rounded-xl bg-gray-50 p-3 sm:grid-cols-2">
            <p className="min-w-0 text-sm text-gray-600">الرابط المختصر: <bdi dir="ltr" className="break-all font-mono font-semibold text-gray-900">{inspection.slug}</bdi></p>
            <p className="text-sm text-gray-600">الحالة: <span className={`font-bold ${inspection.isActive?'text-emerald-700':'text-gray-700'}`}>{inspection.isActive?'نشطة':'متوقفة'}</span></p>
            <p className="min-w-0 break-words text-sm text-gray-600">المالك: <span className="font-semibold text-gray-900">{inspection.users?.find((u:User)=>u.role==='ADMIN')?.name||'—'}</span></p>
            <p className="min-w-0 break-all text-sm text-gray-600">اسم المستخدم: <bdi dir="ltr" className="font-mono font-semibold text-gray-900">{inspection.users?.find((u:User)=>u.role==='ADMIN')?.username||'—'}</bdi></p>
          </div>
          <button onClick={()=>setInspection(null)} className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-bold text-gray-600 hover:bg-gray-100">إغلاق ✕</button>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {[['طلاب نشطون',inspection.activeStudentCount],['إجمالي الطلاب',inspection.totalStudentCount],['المواد',inspection._count?.subjects],['المستويات',inspection._count?.levels],['الحضور',inspection._count?.attendances],['الرسوم',inspection._count?.charges],['المدفوعات',inspection._count?.payments],['الامتحانات',inspection._count?.exams]].map(([label,value])=><div key={String(label)} className="min-w-0 rounded-xl bg-slate-50 p-3"><div className="text-xs text-gray-500">{label}</div><div className="mt-1 font-mono text-lg font-bold text-gray-900">{value??0}</div></div>)}
        </div>
        <h3 className="font-bold text-gray-900">مستخدمو الجهة</h3>
        <div className="space-y-2 md:hidden">
          {inspection.users?.map((u:User)=><article key={u.id} className="min-w-0 rounded-xl border border-gray-200 p-3">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <h4 className="min-w-0 break-words font-bold text-gray-900">{u.name}</h4>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${u.isActive?'bg-emerald-50 text-emerald-700':'bg-gray-100 text-gray-700'}`}>{u.isActive?'نشط':'غير نشط'}</span>
            </div>
            <p dir="ltr" className="mt-1 break-all text-left font-mono text-xs text-gray-600">{u.username}</p>
            <p className="mt-2 text-xs text-gray-500">{u.role==='ADMIN'?'مالك / مدير':'مساعد'}</p>
          </article>)}
          {!inspection.users?.length && <p className="py-4 text-center text-sm text-gray-500">مفيش مستخدمين مسجلين للجهة دي.</p>}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-right text-sm">
            <thead className="border-b border-gray-100 text-gray-500"><tr><th className="p-2">الاسم</th><th className="p-2">اسم المستخدم</th><th className="p-2">الدور</th><th className="p-2">الحالة</th></tr></thead>
            <tbody className="divide-y divide-gray-100">{inspection.users?.map((u:User)=><tr key={u.id}><td className="p-2">{u.name}</td><td dir="ltr" className="p-2 text-left font-mono">{u.username}</td><td className="p-2">{u.role==='ADMIN'?'مالك / مدير':'مساعد'}</td><td className="p-2">{u.isActive?'نشط':'غير نشط'}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    )}

    {modal && (
      <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/45 p-3 sm:items-center sm:p-5">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="platform-modal-title"
          className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-gray-100 bg-white p-4 shadow-2xl sm:max-h-[calc(100dvh-2rem)] sm:rounded-3xl sm:p-6"
        >
          <div className="mb-5 flex min-w-0 items-center justify-between gap-3">
            <h2 id="platform-modal-title" className="min-w-0 break-words text-xl font-extrabold text-gray-900">
              {modal==='create'?'إنشاء جهة تعليمية':modal==='edit'?'تعديل الجهة':modal==='delete'?'حذف الجهة نهائياً':modal==='owner'?'تحديث حساب المالك':'إعدادات حساب مدير المنصة'}
            </h2>
            <button onClick={()=>{setModal(null);setCreated(null);setError('');}} aria-label="إغلاق" className="grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200">✕</button>
          </div>
          {modal==='profile'&&<form onSubmit={saveProfile} className="space-y-4"><p className="rounded-xl bg-blue-50 p-3 text-sm leading-6 text-blue-900">تقدر تحدّث اسم العرض واسم المستخدم وكلمة المرور من حسابك. بعد التحديث، هتبدأ جلسة جديدة وهتتوقف الرموز القديمة.</p><label className="block text-sm font-bold">الاسم<input required maxLength={160} value={profileName} onChange={e=>setProfileName(e.target.value)} className={inputClass}/></label><label className="block text-sm font-bold">اسم المستخدم<input required maxLength={80} autoComplete="username" dir="ltr" value={profileUsername} onChange={e=>setProfileUsername(e.target.value)} className={`${inputClass} text-left font-mono`}/></label><label className="block text-sm font-bold">كلمة مرور جديدة <span className="font-normal text-gray-500">(اختياري)</span><input minLength={8} maxLength={200} type="password" autoComplete="new-password" dir="ltr" value={profilePassword} onChange={e=>setProfilePassword(e.target.value)} className={`${inputClass} text-left font-mono`}/></label>{error&&<p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}<button className={`${buttonClass} w-full bg-blue-700 text-white hover:bg-blue-800`}>احفظ بيانات الحساب</button></form>}
          {modal==='create'&&!created&&<form onSubmit={createTenant} className="space-y-4"><label className="block text-sm font-semibold text-gray-700">اسم الجهة<input required maxLength={160} value={name} onChange={e=>{setName(e.target.value);if(!slugTouched)setSlug(suggestSlug(e.target.value));}} className={inputClass}/></label><label className="block text-sm font-semibold text-gray-700">الرابط المختصر<input required pattern="[a-z0-9-]+" maxLength={80} dir="ltr" value={slug} onChange={e=>{setSlugTouched(true);setSlug(e.target.value);}} className={`${inputClass} text-left font-mono`}/></label><p className="break-words text-sm text-blue-700">رابط ولي الأمر: <bdi dir="ltr" className="break-all font-mono">{parentUrl||'—'}</bdi></p><label className="block text-sm font-semibold text-gray-700">اسم مستخدم المالك<input required dir="ltr" value={username} onChange={e=>setUsername(e.target.value)} className={`${inputClass} text-left font-mono`}/></label><label className="block text-sm font-semibold text-gray-700">كلمة مرور أولية<input required minLength={8} type="password" dir="ltr" value={password} onChange={e=>setPassword(e.target.value)} className={`${inputClass} text-left font-mono`}/></label><p className="text-sm leading-6 text-gray-500">هيتعمل حساب مدير للجهة وإعدادها الأساسي، من غير مستويات أو مواد أو رسوم.</p><button className={`${buttonClass} w-full bg-blue-700 text-white hover:bg-blue-800`}>إنشاء الجهة</button></form>}
          {modal==='create'&&created&&<div className="space-y-4"><div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"><p className="font-bold">الجهة والحساب اتعملوا بنجاح.</p><p className="mt-2 text-sm">بيانات المالك (هتظهر هنا مرة واحدة):</p><p>اسم المستخدم: <bdi dir="ltr" className="font-mono font-bold">{created.owner.username}</bdi></p><p>كلمة المرور: <bdi dir="ltr" className="font-mono font-bold">{password}</bdi></p><p className="mt-2 break-all text-xs">رابط ولي الأمر: <bdi dir="ltr" className="font-mono">{parentUrl}</bdi></p></div><button onClick={()=>{setModal(null);setCreated(null);}} className={`${buttonClass} w-full bg-blue-700 text-white hover:bg-blue-800`}>تم</button></div>}
          {modal==='edit'&&<form onSubmit={saveTenant} className="space-y-4"><label className="block text-sm font-semibold text-gray-700">اسم الجهة<input required value={name} onChange={e=>setName(e.target.value)} className={inputClass}/></label><p className="text-sm text-gray-500">الرابط المختصر ثابت ومش بيتغير.</p><button className={`${buttonClass} w-full bg-blue-700 text-white hover:bg-blue-800`}>احفظ التعديلات</button></form>}
          {modal==='owner'&&<form onSubmit={saveOwner} className="space-y-4"><p className="text-sm leading-6 text-gray-600">تقدر تحدّث الحساب من غير كلمة المرور الحالية. سيب كلمة المرور الجديدة فاضية لو مش عايز تغيّرها.</p><label className="block text-sm font-semibold text-gray-700">اسم المستخدم<input required dir="ltr" value={username} onChange={e=>setUsername(e.target.value)} className={`${inputClass} text-left font-mono`}/></label><label className="block text-sm font-semibold text-gray-700">كلمة مرور جديدة<input minLength={8} type="password" dir="ltr" value={password} onChange={e=>setPassword(e.target.value)} className={`${inputClass} text-left font-mono`}/></label><button className={`${buttonClass} w-full bg-blue-700 text-white hover:bg-blue-800`}>احفظ بيانات المالك</button></form>}
          {modal==='delete'&&<form onSubmit={deleteTenant} className="space-y-4"><div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm leading-6 text-rose-900"><b>تحذير: الحذف نهائي ومش ممكن التراجع عنه.</b><p className="mt-2">هيتم حذف الجهة «{selected?.name}» وكل الطلاب والمستخدمين والحضور والرسوم والمدفوعات والامتحانات والإعدادات التابعة لها.</p><p className="mt-2">اكتب الرابط المختصر <bdi dir="ltr" className="font-mono font-bold">{selected?.slug}</bdi> للتأكيد.</p></div><label className="block text-sm font-semibold text-gray-700">الرابط المختصر للتأكيد<input required dir="ltr" value={confirmation} onChange={e=>setConfirmation(e.target.value)} className={`${inputClass} text-left font-mono`} placeholder="اكتب الرابط المختصر"/></label><button disabled={confirmation!==selected?.slug} className={`${buttonClass} w-full bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-40`}>حذف نهائي</button></form>}
        </div>
      </div>
    )}
  </div>;
}

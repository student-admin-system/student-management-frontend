'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  CreditCard,
  BookOpen,
  DollarSign,
  FileBarChart,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronDown,
  ShieldCheck,
  UserCheck,
  Wallet,
  Layers,
  FileText,
  ClipboardList,
} from 'lucide-react';

export function Navbar() {
  const { user, isAdmin, isAssistant, logout } = useAuth();
  const pathname = usePathname();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const adminMenuRef = useRef<HTMLDivElement>(null);
  const reportsMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click or escape key
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (adminMenuRef.current && !adminMenuRef.current.contains(target)) {
        setAdminMenuOpen(false);
      }
      if (reportsMenuRef.current && !reportsMenuRef.current.contains(target)) {
        setReportsOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setAdminMenuOpen(false);
        setReportsOpen(false);
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousDocumentOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousDocumentOverflow;
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const desktopBreakpoint = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileMenuOpen(false);
    };

    desktopBreakpoint.addEventListener('change', closeOnDesktop);
    return () => desktopBreakpoint.removeEventListener('change', closeOnDesktop);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setAdminMenuOpen(false);
    setReportsOpen(false);
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Public presentation routes have their own navigation and should not show staff controls.
  if (pathname === '/login' || pathname === '/landing' || pathname === '/demo' || pathname === '/parent' || !user) return null;

  const isActive = (path: string) => {
    if (path === '/') return pathname === '/';
    return pathname.startsWith(path);
  };

  const isReportsActive = pathname.startsWith('/reports');
  const isAdminMenuActive =
    pathname.startsWith('/subjects') ||
    pathname.startsWith('/fees');

  const navLinkClass = (path: string) => `
    flex min-h-11 items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors duration-150
    ${
      isActive(path)
        ? 'bg-blue-700 text-white shadow-sm shadow-blue-900/10'
        : 'text-gray-700 hover:text-blue-700 hover:bg-blue-50 active:bg-blue-100'
    }
  `;

  const dropdownTriggerClass = (active: boolean) => `
    flex min-h-11 items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors duration-150
    ${
      active
        ? 'bg-blue-700 text-white shadow-sm shadow-blue-900/10'
        : 'text-gray-700 hover:text-blue-700 hover:bg-blue-50 active:bg-blue-100'
    }
  `;

  const mobileDrawer = mobileMenuOpen && typeof document !== 'undefined'
    ? createPortal(
        <div className="fixed inset-x-0 top-16 bottom-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 h-full w-full cursor-pointer bg-slate-950/35 backdrop-blur-[1px]"
          />
          <div
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="القائمة الرئيسية"
            className="absolute right-0 top-0 bottom-0 z-10 flex w-[min(88vw,24rem)] flex-col overflow-hidden border-l border-gray-200 bg-white shadow-2xl animate-in slide-in-from-right-4 duration-200"
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
              <div>
                <p className="text-sm font-extrabold text-gray-900">القائمة</p>
                <p className="mt-0.5 text-xs text-gray-500">اختار الصفحة اللي محتاجها</p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                aria-label="إغلاق القائمة"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
              {user && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-100 bg-blue-50/70 p-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white shadow-sm">
                      {user.name.trim().charAt(0) || 'أ'}
                    </div>
                    <div>
                      <div className="text-sm font-extrabold text-gray-900">{user.name}</div>
                      <div className="text-xs font-semibold text-blue-700">
                        {user.role === 'ADMIN' ? 'مدير النظام' : 'مساعد'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={logout}
                    type="button"
                    className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-50 active:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>خروج</span>
                  </button>
                </div>
              )}

              <nav aria-label="روابط الصفحات" className="space-y-4">
                <div className="space-y-1">
                  <div className="px-3 py-1 text-xs font-bold text-gray-500">الرئيسية والعمليات</div>
                  <Link href="/" aria-current={isActive('/') ? 'page' : undefined} className={navLinkClass('/')}>
                    <LayoutDashboard className="h-4 w-4" />
                    <span>الرئيسية</span>
                  </Link>
                  <Link href="/students" aria-current={isActive('/students') ? 'page' : undefined} className={navLinkClass('/students')}>
                    <Users className="h-4 w-4" />
                    <span>الطلاب</span>
                  </Link>
                  <Link href="/attendance" aria-current={isActive('/attendance') ? 'page' : undefined} className={navLinkClass('/attendance')}>
                    <CalendarCheck className="h-4 w-4" />
                    <span>تسجيل الحضور</span>
                  </Link>
                  <Link href="/payments" aria-current={isActive('/payments') ? 'page' : undefined} className={navLinkClass('/payments')}>
                    <CreditCard className="h-4 w-4" />
                    <span>الدفعات</span>
                  </Link>
                  <Link href="/exams" aria-current={isActive('/exams') ? 'page' : undefined} className={navLinkClass('/exams')}>
                    <ClipboardList className="h-4 w-4 text-amber-600" />
                    <span>الامتحانات والدرجات</span>
                  </Link>

                  {isAdmin && (
                    <>
                      <div className="px-3 pb-1 pt-2 text-xs font-bold text-gray-500">الإدارة الأكاديمية والمالية</div>
                      <Link href="/subjects" aria-current={isActive('/subjects') ? 'page' : undefined} className={navLinkClass('/subjects')}>
                        <BookOpen className="h-4 w-4 text-indigo-600" />
                        <span>المواد والمستويات</span>
                      </Link>
                      <Link href="/fees" aria-current={isActive('/fees') ? 'page' : undefined} className={navLinkClass('/fees')}>
                        <DollarSign className="h-4 w-4 text-emerald-600" />
                        <span>لائحة المصروفات</span>
                      </Link>
                    </>
                  )}

                  <div className="px-3 pb-1 pt-2 text-xs font-bold text-gray-500">التقارير والكشوف</div>
                  <Link href="/reports/statement" aria-current={isActive('/reports/statement') ? 'page' : undefined} className={navLinkClass('/reports/statement')}>
                    <FileText className="h-4 w-4 text-blue-500" />
                    <span>كشف حساب طالب</span>
                  </Link>
                  <Link href="/reports/attendance" aria-current={isActive('/reports/attendance') ? 'page' : undefined} className={navLinkClass('/reports/attendance')}>
                    <CalendarCheck className="h-4 w-4 text-emerald-500" />
                    <span>تقرير الحضور والغياب</span>
                  </Link>
                  <Link href="/reports/collections" aria-current={isActive('/reports/collections') ? 'page' : undefined} className={navLinkClass('/reports/collections')}>
                    <Wallet className="h-4 w-4 text-amber-500" />
                    <span>تحصيلات اليوم</span>
                  </Link>
                  {(isAdmin || isAssistant) && (
                    <Link href="/reports/debtors" aria-current={isActive('/reports/debtors') ? 'page' : undefined} className={navLinkClass('/reports/debtors')}>
                      <span className="ml-1 h-2 w-2 rounded-full bg-rose-500" />
                      <span>المديونيات</span>
                    </Link>
                  )}
                  {isAdmin && (
                    <>
                      <Link href="/reports/financial" aria-current={isActive('/reports/financial') ? 'page' : undefined} className={navLinkClass('/reports/financial')}>
                        <span className="ml-1 h-2 w-2 rounded-full bg-indigo-500" />
                        <span>الملخص المالي الشهري</span>
                      </Link>
                      <Link href="/settings" aria-current={isActive('/settings') ? 'page' : undefined} className={navLinkClass('/settings')}>
                        <Settings className="h-4 w-4" />
                        <span>إعدادات النظام</span>
                      </Link>
                    </>
                  )}
                </div>
              </nav>
            </div>
          </div>
        </div>,
        document.body,
      )
    : null;

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-gray-200/80 sticky top-0 z-50 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand Logo & Desktop Navigation */}
          <div className="flex items-center gap-5 lg:gap-7">
            <Link
              href="/"
              className="flex min-w-0 items-center gap-2.5 font-black text-lg sm:text-xl text-gray-900 group transition-all"
            >
              <Image
                src="/Tollabi.png"
                alt="شعار طلّابي"
                width={1274}
                height={678}
                className="h-10 w-auto max-w-[120px] shrink-0 object-contain sm:max-w-[150px]"
              />
            </Link>

            {/* Desktop Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1">
              <Link href="/" className={navLinkClass('/')}>
                <LayoutDashboard className="w-4 h-4" />
                <span>الرئيسية</span>
              </Link>

              <Link href="/students" className={navLinkClass('/students')}>
                <Users className="w-4 h-4" />
                <span>الطلاب</span>
              </Link>

              <Link href="/attendance" className={navLinkClass('/attendance')}>
                <CalendarCheck className="w-4 h-4" />
                <span>تسجيل الحضور</span>
              </Link>

              <Link href="/payments" className={navLinkClass('/payments')}>
                <CreditCard className="w-4 h-4" />
                <span>المدفوعات</span>
              </Link>

              {/* Management Dropdown for Admin */}
              {isAdmin && (
                <div className="relative" ref={adminMenuRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setAdminMenuOpen(!adminMenuOpen);
                      setReportsOpen(false);
                      setUserMenuOpen(false);
                    }}
                    className={dropdownTriggerClass(isAdminMenuActive)}
                    aria-expanded={adminMenuOpen}
                  >
                    <Layers className="w-4 h-4" />
                    <span>الإدارة والتهيئة</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        adminMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {adminMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-xl border border-gray-100 py-2.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-4 py-1.5 text-[11px] font-bold text-gray-400 tracking-wider">
                        التهيئة الأكاديمية والمالية
                      </div>

                      <Link
                        href="/subjects"
                        className="flex items-start gap-3 px-4 py-2.5 hover:bg-blue-50/80 transition-colors group"
                      >
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-100">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-gray-800 group-hover:text-blue-700">
                            المواد والمستويات
                          </div>
                          <div className="text-xs text-gray-500">المناهج والصفوف الدراسية</div>
                        </div>
                      </Link>

                      <Link
                        href="/fees"
                        className="flex items-start gap-3 px-4 py-2.5 hover:bg-blue-50/80 transition-colors group"
                      >
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-100">
                          <DollarSign className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-gray-800 group-hover:text-blue-700">
                            لائحة المصروفات
                          </div>
                          <div className="text-xs text-gray-500">تسعير الحصص والاشتراكات الشهرية</div>
                        </div>
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Reports Dropdown */}
              <div className="relative" ref={reportsMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setReportsOpen(!reportsOpen);
                    setAdminMenuOpen(false);
                    setUserMenuOpen(false);
                  }}
                  className={dropdownTriggerClass(isReportsActive)}
                  aria-expanded={reportsOpen}
                >
                  <FileBarChart className="w-4 h-4" />
                  <span>التقارير</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-200 ${
                      reportsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {reportsOpen && (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white shadow-xl border border-gray-100 py-2.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-4 py-1.5 text-[11px] font-bold text-gray-400 tracking-wider">
                      التقارير التشغيلية
                    </div>

                    <Link
                      href="/reports/statement"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 font-medium transition-colors"
                    >
                      <FileText className="w-4 h-4 text-blue-500" />
                      <span>كشف حساب طالب</span>
                    </Link>

                    <Link
                      href="/reports/attendance"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 font-medium transition-colors"
                    >
                      <CalendarCheck className="w-4 h-4 text-emerald-500" />
                      <span>تقرير الحضور اليومي</span>
                    </Link>

                    <Link
                      href="/exams"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-amber-50 hover:text-amber-700 font-medium transition-colors"
                    >
                      <ClipboardList className="w-4 h-4 text-amber-500" />
                      <span>الامتحانات والدرجات</span>
                    </Link>

                    <Link
                      href="/reports/collections"
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 font-medium transition-colors"
                    >
                      <Wallet className="w-4 h-4 text-amber-500" />
                      <span>تحصيلات اليوم</span>
                    </Link>

                    {(isAdmin || isAssistant) && (
                      <>
                        <div className="border-t border-gray-100 my-1.5"></div>
                        <div className="px-4 py-1.5 text-[11px] font-bold text-gray-400 tracking-wider">
                          التقارير المالية والرقابية
                        </div>

                        <Link
                          href="/reports/debtors"
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-rose-50 hover:text-rose-700 font-medium transition-colors"
                        >
                          <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                          <span>قائمة المدينين والمتأخرات</span>
                        </Link>

                        {isAdmin && (
                          <Link
                            href="/reports/financial"
                            className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 font-medium transition-colors"
                          >
                            <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                            <span>الملخص المالي الشهري</span>
                          </Link>
                        )}

                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Admin Direct Settings Link */}
              {isAdmin && (
                <Link href="/settings" className={navLinkClass('/settings')} title="إعدادات النظام">
                  <Settings className="w-4 h-4" />
                  <span>الإعدادات</span>
                </Link>
              )}
            </nav>
          </div>

          {/* User Profile & Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {user && (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(!userMenuOpen);
                    setAdminMenuOpen(false);
                    setReportsOpen(false);
                  }}
                  className="flex min-h-11 items-center gap-2.5 rounded-2xl border border-transparent p-1.5 transition-colors hover:border-gray-200 hover:bg-gray-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:px-3 sm:py-1.5"
                  aria-expanded={userMenuOpen}
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    {user.name.trim().charAt(0) || 'أ'}
                  </div>

                  <div className="hidden md:flex flex-col text-right">
                    <span className="text-sm font-bold text-gray-800 leading-tight">
                      {user.name}
                    </span>
                    <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-1">
                      {user.role === 'ADMIN' ? (
                        <>
                          <ShieldCheck className="w-3 h-3 text-emerald-600" />
                          <span className="text-emerald-700 font-bold">مدير النظام</span>
                        </>
                      ) : (
                        <>
                          <UserCheck className="w-3 h-3 text-blue-600" />
                          <span className="text-blue-700 font-bold">مساعد</span>
                        </>
                      )}
                    </span>
                  </div>

                  <ChevronDown
                    className={`hidden sm:block w-4 h-4 text-gray-400 transition-transform duration-200 ${
                      userMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {/* User Dropdown Menu */}
                {userMenuOpen && (
                  <div className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-56 rounded-2xl bg-white shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <div className="font-bold text-sm text-gray-900">{user.name}</div>
                      <div className="text-xs text-gray-500 font-mono mt-0.5">@{user.username}</div>
                      <div className="mt-1.5 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                        {user.role === 'ADMIN' ? 'صلاحيات كاملة (مدير)' : 'صلاحيات مساعد'}
                      </div>
                    </div>

                    {isAdmin && (
                      <Link
                        href="/settings"
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 font-medium transition-colors"
                      >
                        <Settings className="w-4 h-4 text-gray-500" />
                        <span>إعدادات النظام والنسخ الاحتياطي</span>
                      </Link>
                    )}

                    <div className="border-t border-gray-100 my-1"></div>

                    <button
                      type="button"
                      onClick={logout}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-rose-600 hover:bg-rose-50 font-bold transition-colors text-right"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>تسجيل الخروج</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
              className="lg:hidden inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-gray-700 transition-colors hover:bg-blue-50 hover:text-blue-700 active:bg-blue-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation-drawer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {mobileDrawer}
    </header>
  );
}

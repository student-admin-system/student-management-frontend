import React from 'react';

export function SkeletonBlock({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}

export function StudentRowsSkeleton({ mode = 'cards' }: { mode?: 'cards' | 'table' }) {
  return mode === 'cards' ? (
    <div className="divide-y divide-gray-100" role="status" aria-label="بنحمّل الطلاب...">
      <span className="sr-only">بنحمّل الطلاب...</span>
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 px-3 py-4">
          <SkeletonBlock className="h-7 w-12 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2">
            <SkeletonBlock className="h-4 w-2/3 max-w-48" />
            <SkeletonBlock className="h-3 w-1/2 max-w-36" />
          </div>
          <SkeletonBlock className="h-7 w-20 shrink-0" />
        </div>
      ))}
    </div>
  ) : (
    <div className="space-y-4 p-5" role="status" aria-label="بنحمّل الطلاب...">
      <span className="sr-only">بنحمّل الطلاب...</span>
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="grid grid-cols-5 gap-4">
          {Array.from({ length: 5 }, (_, cell) => (
            <SkeletonBlock key={cell} className={`h-4 ${cell === 1 ? 'w-4/5' : 'w-2/3'}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

/** Responsive page-shaped fallback used while a route or protected session loads. */
export function ScreenLoadingSkeleton({ label = 'بنجهّز الصفحة...' }: { label?: string }) {
  return (
    <section className="mx-auto w-full max-w-7xl space-y-5 py-2" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      <div className="space-y-2">
        <SkeletonBlock className="h-7 w-40 max-w-[65%]" />
        <SkeletonBlock className="h-4 w-64 max-w-[90%]" />
      </div>
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <SkeletonBlock className="h-10 w-full sm:w-2/3" />
        {Array.from({ length: 5 }, (_, index) => (
          <SkeletonBlock key={index} className="h-12 w-full" />
        ))}
      </div>
    </section>
  );
}

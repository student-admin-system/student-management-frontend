'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function LegacyParentPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    api.get<{ slug: string | null; hasSingleTenant: boolean }>('/parent-inquiry/legacy-target')
      .then((result) => {
        if (result.hasSingleTenant && result.slug) router.replace(`/parent/${encodeURIComponent(result.slug)}`);
        else setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [router]);

  if (checking) return <main className="mx-auto max-w-xl p-8 text-center" aria-live="polite">جاري التحقق من بوابة ولي الأمر...</main>;
  return (
    <main className="mx-auto max-w-xl space-y-3 rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs">
      <h1 className="text-xl font-extrabold text-gray-900">بوابة ولي الأمر</h1>
      <p className="text-sm leading-7 text-gray-600">يرجى استخدام رابط بوابة ولي الأمر المخصص الذي أرسله إليك المدرس.</p>
    </main>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Icon from '@/components/Icon';

/** Apple iOS Dynamic Island uslubidagi yuqori suzuvchi bildirishnoma (?saved=1). */
export default function SavedToast() {
  const [show, setShow] = useState<'ok' | 'quota' | 'error' | null>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    const v = url.searchParams.get('saved');
    if (!v) return;
    url.searchParams.delete('saved');
    window.history.replaceState(null, '', url.pathname + (url.search || ''));
    setShow(v === 'quota' ? 'quota' : v === 'error' ? 'error' : 'ok');
    const t = setTimeout(() => setShow(null), v === '1' ? 3500 : 9000);
    return () => clearTimeout(t);
  }, []);

  if (!show) return null;
  return (
    <div
      role="status"
      className="ios-toast ios-chrome fixed left-1/2 top-4 z-[120] flex max-w-[92vw] -translate-x-1/2 items-center gap-2.5 rounded-full px-4 py-2.5 text-[14px] font-semibold text-fg shadow-lg"
      style={{ border: '0.5px solid var(--line)' }}
    >
      <span
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${
          show === 'ok' ? 'bg-[var(--ios-green)]' : 'bg-[var(--ios-orange)]'
        }`}
      >
        <Icon name={show === 'ok' ? 'check' : 'info'} className="h-3.5 w-3.5" strokeWidth={2.8} />
      </span>
      <span>
        {show === 'ok'
          ? 'Saqlandi'
          : show === 'quota'
            ? 'Saqlandi (tarjima limiti tugagan, bo‘sh tillar keyin to‘ldiriladi)'
            : 'Saqlandi (avto tarjima xizmati javob bermadi)'}
      </span>
    </div>
  );
}

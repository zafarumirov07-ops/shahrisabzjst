'use client';

import { useEffect, useState } from 'react';
import Icon from '@/components/Icon';

/** Apple iOS uslubidagi Yorug' / Qorong'u rejim tugmasi (faqat admin panel uchun). */
export default function AdminThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.getAttribute('data-admin-theme') === 'dark');
    setMounted(true);
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.setAttribute('data-admin-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-admin-theme');
    }
    try {
      localStorage.setItem('admin_theme', next ? 'dark' : 'light');
    } catch {
      /* e'tiborsiz */
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Yorug' rejimga o'tish" : "Qorong'u rejimga o'tish"}
      title={dark ? "Yorug' rejim" : "Qorong'u rejim"}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full bg-surface2 text-fg transition hover:opacity-80 active:scale-95 ${className}`}
    >
      <Icon name={mounted && dark ? 'sun' : 'moon'} className="h-[18px] w-[18px]" strokeWidth={1.9} />
    </button>
  );
}

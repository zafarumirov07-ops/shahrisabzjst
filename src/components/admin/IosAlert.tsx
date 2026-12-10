'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** Haqiqiy Apple iOS Alert Dialog (window.confirm o'rniga). */
export default function IosAlert({
  open,
  title,
  message,
  confirmLabel = "O'chirish",
  cancelLabel = 'Bekor qilish',
  destructive = true,
  busy = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="ios-alert-title"
      aria-describedby="ios-alert-msg"
      onClick={() => !busy && onClose()}
    >
      <div className="ios-alert" onClick={(e) => e.stopPropagation()}>
        <div className="px-5 pb-4 pt-5 text-center">
          <h2 id="ios-alert-title" className="text-[17px] font-semibold leading-snug text-fg">
            {title}
          </h2>
          <p id="ios-alert-msg" className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
            {message}
          </p>
        </div>
        <div className="grid grid-cols-2" style={{ borderTop: '0.5px solid var(--line)' }}>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="py-3 text-[16px] font-medium text-accent transition hover:bg-surface2 active:bg-surface2 disabled:opacity-50"
            style={{ borderRight: '0.5px solid var(--line)' }}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`py-3 text-[16px] font-semibold transition hover:bg-surface2 active:bg-surface2 disabled:opacity-50 ${
              destructive ? 'text-[var(--ios-red)]' : 'text-accent'
            }`}
          >
            {busy ? '…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

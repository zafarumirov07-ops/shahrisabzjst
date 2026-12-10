'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useState, useTransition } from 'react';
import { deleteRecord, login, type LoginState } from '@/app/admin/actions';
import IosAlert from './IosAlert';

export function DeleteButton({ resourceKey, id, label }: { resourceKey: string; id: string; label: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <button
        type="button"
        disabled={pending}
        className="rounded-[9px] px-2.5 py-1 text-[13.5px] font-semibold text-[var(--ios-red)] transition hover:bg-[var(--ios-red-soft)] active:scale-95 disabled:opacity-50"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {pending ? '…' : 'O‘chirish'}
      </button>
      {error && <span className="ml-2 text-xs text-[var(--ios-red)]">{error}</span>}
      <IosAlert
        open={open}
        title="O‘chirishni tasdiqlang"
        message={`"${label}" o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.`}
        confirmLabel="O‘chirish"
        cancelLabel="Bekor qilish"
        destructive
        busy={pending}
        onClose={() => setOpen(false)}
        onConfirm={() => {
          startTransition(async () => {
            const res = await deleteRecord(resourceKey, id);
            setOpen(false);
            if (res.error) setError(res.error);
            else router.refresh();
          });
        }}
      />
    </>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});

  return (
    <form action={action} className="space-y-4">
      {state.error && (
        <p role="alert" className="rounded-[12px] bg-[var(--ios-red-soft)] px-4 py-3 text-center text-[13.5px] font-medium text-[var(--ios-red)]">
          {state.error}
        </p>
      )}
      <div className="ios-group ios-group-rows overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-1">
          <label htmlFor="login" className="w-20 shrink-0 text-[15px] font-medium text-muted">
            Login
          </label>
          <input
            id="login"
            name="login"
            type="text"
            required
            autoComplete="username"
            placeholder="admin"
            className="w-full bg-transparent py-3 text-[15.5px] text-fg outline-none placeholder:text-[var(--muted-2)]"
          />
        </div>
        <div className="flex items-center gap-3 px-4 py-1">
          <label htmlFor="password" className="w-20 shrink-0 text-[15px] font-medium text-muted">
            Parol
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            placeholder="••••••••"
            className="w-full bg-transparent py-3 text-[15.5px] text-fg outline-none placeholder:text-[var(--muted-2)]"
          />
        </div>
      </div>
      <button type="submit" className="btn w-full !py-3 text-[16px]" disabled={pending}>
        {pending ? 'Kirilmoqda…' : 'Kirish'}
      </button>
    </form>
  );
}

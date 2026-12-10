'use client';

import Icon from '@/components/Icon';

/** Apple iOS uslubidagi xato kartasi. */
export default function PanelError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="ios-group mx-auto max-w-md space-y-3 p-8 text-center" role="alert">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--ios-red-soft)] text-[var(--ios-red)]">
        <Icon name="info" className="h-6 w-6" />
      </span>
      <h1 className="text-[19px] font-bold text-fg">Sahifani yuklab bo‘lmadi</h1>
      <p className="text-[14px] leading-relaxed text-muted">
        Server yoki baza bilan aloqada muammo bo‘ldi. Bir ozdan keyin qayta urinib ko‘ring.
        {error.digest ? ` (kod: ${error.digest})` : ''}
      </p>
      <div className="pt-2">
        <button type="button" className="btn" onClick={() => reset()}>
          Qayta urinish
        </button>
      </div>
    </div>
  );
}

import { Spinner } from '@/components/admin/AdminNav';

/** Apple iOS uslubidagi Inset Grouped skeleton yuklanish holati. */
export default function PanelLoading() {
  return (
    <div className="space-y-5" role="status" aria-live="polite" aria-label="Yuklanmoqda">
      <div className="flex items-center gap-3">
        <div className="h-9 w-48 animate-pulse rounded-[10px] bg-surface2" />
        <span className="inline-flex items-center gap-2 text-sm text-muted">
          <Spinner className="h-4 w-4 text-accent" />
          Yuklanmoqda…
        </span>
      </div>
      <div className="ios-group ios-group-rows overflow-hidden">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <div className="h-4 w-1/2 animate-pulse rounded-md bg-surface2" />
            <div className="h-4 w-16 animate-pulse rounded-full bg-surface2" />
            <div className="ml-auto h-4 w-20 animate-pulse rounded-md bg-surface2" />
          </div>
        ))}
      </div>
    </div>
  );
}

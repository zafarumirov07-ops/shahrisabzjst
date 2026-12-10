'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteMedia } from '@/app/admin/actions';
import Icon from '@/components/Icon';
import { filesFromPasteData, readFilesFromClipboard } from '@/lib/admin/clipboard';
import { uploadFile, type MediaRow } from '@/lib/admin/upload';
import { fileSizeLabel } from '@/lib/utils';
import IosAlert from './IosAlert';

export default function MediaLibrary({ initial }: { initial: MediaRow[] }) {
  const [items, setItems] = useState<MediaRow[]>(initial);
  const [filter, setFilter] = useState<'all' | MediaRow['kind']>('all');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<MediaRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const onFiles = useCallback(async (files: FileList | File[] | null) => {
    const list = files ? Array.from(files) : [];
    if (list.length === 0) return;
    setUploading(true);
    setError(null);
    setNotice(null);
    for (const file of list) {
      try {
        const row = await uploadFile(file);
        setItems((cur) => [row, ...cur]);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Yuklashda xatolik');
      }
    }
    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  }, []);

  useEffect(() => {
    function onWinPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const pasted = filesFromPasteData(e.clipboardData, 'any');
      if (pasted.length > 0) {
        e.preventDefault();
        void onFiles(pasted);
      }
    }
    window.addEventListener('paste', onWinPaste);
    return () => window.removeEventListener('paste', onWinPaste);
  }, [onFiles]);

  async function onPasteClick() {
    setError(null);
    setNotice(null);
    const { files, hint } = await readFilesFromClipboard('any');
    if (files.length > 0) await onFiles(files);
    else if (hint) setNotice(hint);
  }

  async function confirmRemove() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await deleteMedia(toDelete.id);
    setDeleting(false);
    if (res.error) {
      setToDelete(null);
      return setError(res.error);
    }
    setItems((cur) => cur.filter((i) => i.id !== toDelete.id));
    setToDelete(null);
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(url);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      window.prompt('Havolani nusxalang:', url);
    }
  }

  const shown = filter === 'all' ? items : items.filter((i) => i.kind === filter);

  return (
    <div
      className={`space-y-5 rounded-2xl transition ${dragging ? 'bg-[var(--accent-soft)] p-3 ring-2 ring-dashed ring-accent' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void onFiles(e.dataTransfer.files);
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="segmented" role="tablist" aria-label="Media turi">
          {(['all', 'image', 'video', 'file'] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={filter === k}
              onClick={() => setFilter(k)}
            >
              {k === 'all' ? 'Barchasi' : k === 'image' ? 'Rasmlar' : k === 'video' ? 'Videolar' : 'Fayllar'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={inputRef} type="file" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
          <button type="button" className="btn" disabled={uploading} onClick={() => inputRef.current?.click()}>
            <Icon name="upload" className="h-[18px] w-[18px]" />
            {uploading ? 'Yuklanmoqda…' : 'Fayl yuklash'}
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={uploading}
            onClick={() => void onPasteClick()}
            title="Nusxalangan rasm/faylni qo‘yish (Ctrl+V)"
          >
            <Icon name="clipboard" className="h-[18px] w-[18px]" />
            Ctrl+V
          </button>
        </div>
      </div>
      <p className="text-xs text-muted">
        Fayllarni shu yerga tashlang (drag-drop), Ctrl+V bosing yoki tugmadan tanlang. Bitta fayl 50 MB gacha. Katta videolarni YouTube ga joylab, post ichida &quot;Video havola&quot; sifatida qo‘shing. Rasmlar avtomatik siqiladi.
      </p>
      {notice && <p className="rounded-lg bg-[var(--accent-soft)] p-3 text-sm text-accent">{notice}</p>}
      {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600">{error}</p>}

      {shown.length === 0 ? (
        <p className="card p-10 text-center text-muted">Fayllar yo‘q</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {shown.map((item) => (
            <li key={item.id} className="card overflow-hidden">
              <div className="flex aspect-square items-center justify-center bg-page">
                {item.kind === 'image' ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt={item.name} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <span className="chip uppercase">{item.kind === 'video' ? 'video' : item.name.split('.').pop()}</span>
                )}
              </div>
              <div className="p-3">
                <p className="truncate text-sm font-medium" title={item.name}>{item.name}</p>
                <p className="text-xs text-muted">{fileSizeLabel(item.size_bytes)}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button type="button" className="link text-xs font-semibold" onClick={() => void copy(item.url)}>
                    {copied === item.url ? (
                      <span className="inline-flex items-center gap-1">
                        <Icon name="check" className="h-3.5 w-3.5" strokeWidth={2.4} />
                        Nusxalandi
                      </span>
                    ) : (
                      'Havolani nusxalash'
                    )}
                  </button>
                  <button
                    type="button"
                    className="text-xs font-semibold text-[var(--ios-red)] transition hover:opacity-75"
                    onClick={() => setToDelete(item)}
                  >
                    O‘chirish
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <IosAlert
        open={Boolean(toDelete)}
        title="Faylni o‘chirish"
        message={`"${toDelete?.name ?? ''}" o‘chirilsinmi? Bu fayl ishlatilgan joylarda rasm ko‘rinmay qoladi.`}
        confirmLabel="O‘chirish"
        cancelLabel="Bekor qilish"
        destructive
        busy={deleting}
        onClose={() => setToDelete(null)}
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}

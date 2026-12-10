'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Icon, { type IconName } from '@/components/Icon';
import { LOCALES, LOCALE_LABELS, type Locale } from '@/lib/i18n/config';
import { SOCIAL_KEYS, type Field, type Option } from '@/lib/admin/resources';
import { filesFromPasteData, readFilesFromClipboard } from '@/lib/admin/clipboard';
import { toLocalInput, uploadFile, uploadHtmlTest } from '@/lib/admin/upload';
import { needsRaw } from '@/lib/admin/rich-text';
import MediaPicker from './MediaPicker';
import RichEditor from './RichEditor';

// Ko'rish rejimi faqat kerak bo'lganda yuklanadi (forma tezroq ochiladi)
const MarkdownPreview = dynamic(() => import('./MarkdownPreview'), {
  ssr: false,
  loading: () => <p className="text-muted">Yuklanmoqda…</p>,
});

export type I18nValue = Partial<Record<Locale, string>>;

/** Tillar tabi: to'ldirilgan tillar yonida nuqta ko'rsatiladi */
export function LangTabs({
  lang,
  onChange,
  filled,
}: {
  lang: Locale;
  onChange: (l: Locale) => void;
  filled: Record<Locale, boolean>;
}) {
  return (
    <div className="segmented" role="tablist" aria-label="Til">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          role="tab"
          aria-selected={lang === l}
          onClick={() => onChange(l)}
          className="flex items-center gap-1.5 !px-3.5 !py-1.5 !text-sm"
        >
          {LOCALE_LABELS[l]}
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: filled[l] ? 'var(--green)' : 'currentColor', opacity: filled[l] ? 1 : 0.25 }}
          />
        </button>
      ))}
    </div>
  );
}

/**
 * Matn muharriri. Odatda vizual (belgilarsiz): qalin/qiya tugmalar bilan.
 * Faqat vizual ko'rsatib bo'lmaydigan murakkab Markdown (jadval, kod, iqtibos...) bo'lsa, eski Markdown rejimi ochiladi.
 */
function MarkdownEditor({ value, onChange, lang }: { value: string; onChange: (v: string) => void; lang: string }) {
  const [seen, setSeen] = useState(value);
  const [raw, setRaw] = useState(() => needsRaw(value));
  const [preview, setPreview] = useState(false);

  // Qiymat tashqaridan o'zgarsa (til tabi, avto-tarjima) rejimni qayta aniqlaymiz
  if (value !== seen) {
    setSeen(value);
    setRaw(needsRaw(value));
  }
  const emit = (v: string) => {
    setSeen(v);
    onChange(v);
  };

  return (
    <div>
      {raw ? (
        <RawMarkdownEditor value={value} onChange={emit} />
      ) : (
        <>
          <RichEditor
            value={value}
            onChange={emit}
            lang={lang}
            preview={preview}
            onPreview={() => setPreview((v) => !v)}
            previewContent={
              <div className="prose min-h-[10rem] max-w-none p-4">
                {value.trim() ? <MarkdownPreview value={value} /> : <p className="text-muted">Matn bo‘sh</p>}
              </div>
            }
          />
        </>
      )}
    </div>
  );
}

function RawMarkdownEditor({
  value,
  onChange,
  rows = 14,
}: {
  value: string;
  onChange: (v: string) => void;
  rows?: number;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);
  const [picker, setPicker] = useState(false);

  function edit(fn: (sel: string) => { text: string; select?: [number, number] }) {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const sel = value.slice(start, end);
    const { text } = fn(sel);
    const next = value.slice(0, start) + text + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + text.length, start + text.length);
    });
  }

  const tools: Array<{ icon: IconName; title: string; run: () => void }> = [
    { icon: 'heading', title: 'Sarlavha', run: () => edit((s) => ({ text: `\n## ${s || 'Sarlavha'}\n` })) },
    { icon: 'bold', title: 'Qalin', run: () => edit((s) => ({ text: `**${s || 'matn'}**` })) },
    { icon: 'italic', title: 'Qiya', run: () => edit((s) => ({ text: `*${s || 'matn'}*` })) },
    { icon: 'list', title: 'Ro‘yxat', run: () => edit((s) => ({ text: `\n- ${s || 'band'}\n- ` })) },
    { icon: 'link', title: 'Havola', run: () => edit((s) => ({ text: `[${s || 'matn'}](https://)` })) },
    { icon: 'image', title: 'Kutubxonadan rasm qo‘shish', run: () => setPicker(true) },
  ];

  return (
    <div className="overflow-hidden rounded-xl" style={{ background: 'var(--surface-2)' }}>
      <div className="flex flex-wrap items-center gap-1 p-2" style={{ borderBottom: '0.5px solid var(--line)' }}>
        {tools.map((t) => (
          <button
            key={t.icon}
            type="button"
            title={t.title}
            aria-label={t.title}
            onClick={t.run}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:bg-surface hover:text-fg"
          >
            <Icon name={t.icon} className="h-[18px] w-[18px]" />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPreview((v) => !v)}
          className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
            preview ? 'bg-accent text-[var(--accent-fg)]' : 'text-muted hover:text-fg'
          }`}
        >
          <Icon name={preview ? 'edit' : 'eye'} className="h-4 w-4" />
          {preview ? 'Tahrirlash' : 'Ko‘rish'}
        </button>
      </div>
      {preview ? (
        <div className="prose min-h-[10rem] max-w-none p-4">
          {value.trim() ? (
            <MarkdownPreview value={value} />
          ) : (
            <p className="text-muted">Matn bo‘sh</p>
          )}
        </div>
      ) : (
        <textarea
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={rows}
          className="w-full resize-y rounded-b-xl bg-transparent p-4 font-mono text-sm outline-none"
          placeholder="Matnni shu yerga yozing. Markdown: **qalin**, ## sarlavha, - ro‘yxat"
        />
      )}
      {picker && (
        <MediaPicker
          kinds={['image']}
          multiple
          onClose={() => setPicker(false)}
          onSelect={(items) => {
            setPicker(false);
            edit(() => ({ text: items.map((i) => `\n![${i.name}](${i.url})\n`).join('') }));
          }}
        />
      )}
    </div>
  );
}

export function HtmlFileField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [waitingPaste, setWaitingPaste] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const displayName = value ? value.split('/').pop()?.replace(/^[a-z0-9]+-/, '') || value : '';

  const handleFile = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      setError(null);
      setNotice(null);
      setWaitingPaste(false);
      setUploading(true);
      try {
        const path = await uploadHtmlTest(file);
        onChange(path);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Yuklashda xatolik');
      } finally {
        setUploading(false);
        if (inputRef.current) inputRef.current.value = '';
      }
    },
    [onChange],
  );

  // Sahifaning istalgan joyida Ctrl+V bosilganda papkadan nusxalangan .html faylni (yoki kutilayotgan HTML kodni) darhol qabul qiladi
  useEffect(() => {
    function onWinPaste(e: ClipboardEvent) {
      const target = e.target as HTMLElement | null;
      const inEditable = Boolean(
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable),
      );
      const files = filesFromPasteData(e.clipboardData, 'html', {
        allowTextHtml: waitingPaste || !inEditable,
      });
      if (files[0]) {
        e.preventDefault();
        void handleFile(files[0]);
      }
    }
    window.addEventListener('paste', onWinPaste);
    return () => window.removeEventListener('paste', onWinPaste);
  }, [handleFile, waitingPaste]);

  async function handlePasteClick() {
    setError(null);
    setNotice(null);
    zoneRef.current?.focus();
    const { files, waitForKey, hint } = await readFilesFromClipboard('html');
    if (files[0]) {
      await handleFile(files[0]);
    } else if (waitForKey && hint) {
      setWaitingPaste(true);
      setNotice(hint);
    }
  }

  return (
    <div
      ref={zoneRef}
      tabIndex={0}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void handleFile(e.dataTransfer.files?.[0]);
      }}
      className="space-y-2.5 outline-none"
    >
      <input
        ref={inputRef}
        type="file"
        accept=".html,.htm,text/html"
        className="hidden"
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />

      {value ? (
        <div
          className={`flex flex-wrap items-center gap-3 rounded-xl border p-3.5 transition ${
            dragging || waitingPaste ? 'border-accent bg-[var(--accent-soft)]' : 'border-line bg-page'
          }`}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700">
            <Icon name="clipboard" className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{displayName}</p>
            <p className="truncate text-xs text-muted">{value}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/admin/api/test-preview?path=${encodeURIComponent(value)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline !px-3.5 !py-1.5 text-sm"
            >
              <Icon name="eye" className="h-4 w-4" />
              Sinab ko‘rish
            </a>
            <button
              type="button"
              className="btn-outline !px-3.5 !py-1.5 text-sm"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              <Icon name="upload" className="h-4 w-4" />
              {uploading ? 'Yuklanmoqda…' : 'Almashtirish'}
            </button>
            <button
              type="button"
              className="btn-outline !px-3.5 !py-1.5 text-sm"
              disabled={uploading}
              onClick={() => void handlePasteClick()}
              title="Nusxalangan HTML fayl yoki kodni qo‘yish (klaviaturada Ctrl+V ham ishlaydi)"
            >
              <Icon name="clipboard" className="h-4 w-4" />
              Ctrl+V
            </button>
            <button
              type="button"
              className="btn-outline !px-3.5 !py-1.5 text-sm !text-red-600"
              disabled={uploading}
              onClick={() => onChange('')}
            >
              Olib tashlash
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition ${
            dragging || waitingPaste ? 'border-accent bg-[var(--accent-soft)]' : 'border-line bg-page'
          }`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-accent">
            <Icon name="upload" className="h-6 w-6" />
          </span>
          <div>
            <p className="text-sm font-semibold">HTML test faylini tashlang (drag-drop), tanlang yoki klaviaturada Ctrl+V bosing</p>
            <p className="mt-0.5 text-xs text-muted">.html / .htm fayl yoki nusxalangan HTML kod (50 MB gacha)</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              className="btn-outline"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
            >
              <Icon name="upload" className="h-4 w-4" />
              {uploading ? 'Yuklanmoqda…' : 'HTML fayl tanlash'}
            </button>
            <button
              type="button"
              className="btn-outline"
              disabled={uploading}
              onClick={() => void handlePasteClick()}
              title="Nusxalangan HTML kod yoki faylni qo‘yish"
            >
              <Icon name="clipboard" className="h-4 w-4" />
              Ctrl+V (Joylashtirish)
            </button>
          </div>
        </div>
      )}

      {notice && <p className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-accent">{notice}</p>}
      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}

export function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [waitingPaste, setWaitingPaste] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const zoneRef = useRef<HTMLDivElement>(null);

  const uploadDirect = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      if (!file.type.startsWith('image/') && !/\.(?:png|jpe?g|webp|gif|avif)$/i.test(file.name)) {
        setError('Faqat rasm faylini yuklash mumkin.');
        return;
      }
      setError(null);
      setNotice(null);
      setWaitingPaste(false);
      setUploading(true);
      try {
        const row = await uploadFile(file);
        onChange(row.url);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Yuklashda xatolik');
      } finally {
        setUploading(false);
      }
    },
    [onChange],
  );

  useEffect(() => {
    if (!waitingPaste) return;
    function onWinPaste(e: ClipboardEvent) {
      const files = filesFromPasteData(e.clipboardData, 'image');
      if (files[0]) {
        e.preventDefault();
        void uploadDirect(files[0]);
      }
    }
    window.addEventListener('paste', onWinPaste);
    return () => window.removeEventListener('paste', onWinPaste);
  }, [uploadDirect, waitingPaste]);

  async function handlePasteClick() {
    setError(null);
    setNotice(null);
    zoneRef.current?.focus();
    const { files, waitForKey, hint } = await readFilesFromClipboard('image');
    if (files[0]) {
      await uploadDirect(files[0]);
    } else if (waitForKey && hint) {
      setWaitingPaste(true);
      setNotice(hint);
    }
  }

  return (
    <div
      ref={zoneRef}
      tabIndex={0}
      onPaste={(e) => {
        const files = filesFromPasteData(e.clipboardData, 'image');
        if (files[0]) {
          e.preventDefault();
          void uploadDirect(files[0]);
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void uploadDirect(e.dataTransfer.files?.[0]);
      }}
      className="space-y-2 outline-none"
    >
      <div
        className={`flex flex-wrap items-center gap-4 rounded-xl border border-dashed p-3 transition ${
          dragging || waitingPaste ? 'border-accent bg-[var(--accent-soft)]' : 'border-line bg-[var(--surface-3)]'
        }`}
      >
        <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-page text-center text-xs text-muted">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : uploading ? (
            'Yuklanmoqda…'
          ) : (
            'Rasm tashlang'
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-outline" disabled={uploading} onClick={() => setOpen(true)}>
            <Icon name="image" className="h-4 w-4" />
            {value ? 'Almashtirish' : 'Rasm tanlash / yuklash'}
          </button>
          <button
            type="button"
            className="btn-outline"
            disabled={uploading}
            onClick={() => void handlePasteClick()}
            title="Nusxalangan rasmni qo‘yish (Ctrl+V)"
          >
            <Icon name="clipboard" className="h-4 w-4" />
            Ctrl+V
          </button>
          {value && (
            <button type="button" className="btn-outline !text-red-600" disabled={uploading} onClick={() => onChange('')}>
              Olib tashlash
            </button>
          )}
        </div>
      </div>
      {notice && <p className="rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-accent">{notice}</p>}
      {error && <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600">{error}</p>}
      {open && (
        <MediaPicker
          kinds={['image']}
          onClose={() => setOpen(false)}
          onSelect={(items) => {
            setOpen(false);
            if (items[0]) onChange(items[0].url);
          }}
        />
      )}
    </div>
  );
}

export type FieldInputProps = {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
  lang: Locale;
  siteOptions?: Option[];
  /** optionsFrom orqali yuklangan variantlar */
  options?: Option[];
};

export function FieldInput({ field, value, onChange, lang, siteOptions, options }: FieldInputProps) {
  const id = `f-${field.name}`;

  const label = (
    <label htmlFor={id} className="label">
      {field.label}
      {field.required && <span className="ml-0.5 text-red-500">*</span>}
    </label>
  );
  const help = field.help ? <p className="mt-1 text-xs text-muted">{field.help}</p> : null;

  switch (field.type) {
    case 'i18n':
    case 'i18n-textarea':
    case 'i18n-markdown': {
      const obj = (value && typeof value === 'object' ? value : {}) as I18nValue;
      const current = obj[lang] ?? '';
      const set = (v: string) => onChange({ ...obj, [lang]: v });
      return (
        <div>
          {label}
          {field.type === 'i18n' && (
            <input id={id} className="input" value={current} onChange={(e) => set(e.target.value)} lang={lang} />
          )}
          {field.type === 'i18n-textarea' && (
            <textarea id={id} className="input" rows={3} value={current} onChange={(e) => set(e.target.value)} lang={lang} />
          )}
          {field.type === 'i18n-markdown' && <MarkdownEditor value={current} onChange={set} lang={lang} />}
          {help}
        </div>
      );
    }

    case 'textarea':
      return (
        <div>
          {label}
          <textarea
            id={id}
            className="input"
            rows={4}
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
          />
          {help}
        </div>
      );

    case 'number':
      return (
        <div>
          {label}
          <input
            id={id}
            type="number"
            className="input"
            value={value === null || value === undefined ? '' : String(value)}
            onChange={(e) => onChange(e.target.value)}
          />
          {help}
        </div>
      );

    case 'checkbox':
      return (
        <div className="flex items-center justify-between gap-4 rounded-[11px] bg-[var(--surface-3)] px-3.5 py-2.5">
          <div className="min-w-0">
            <label htmlFor={id} className="block cursor-pointer text-[14.5px] font-medium text-fg">
              {field.label}
            </label>
            {help}
          </div>
          <button
            id={id}
            type="button"
            role="switch"
            aria-checked={Boolean(value)}
            onClick={() => onChange(!Boolean(value))}
            className="ios-switch"
          >
            <span className="ios-switch-thumb" />
          </button>
        </div>
      );

    case 'select':
    case 'site': {
      const opts = field.type === 'site' ? siteOptions ?? [] : field.options ?? options ?? [];
      return (
        <div>
          {label}
          <select
            id={id}
            className="input"
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
          >
            {!field.required && <option value="">— tanlanmagan —</option>}
            {opts.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {help}
        </div>
      );
    }

    case 'datetime':
      return (
        <div>
          {label}
          <input
            id={id}
            type="datetime-local"
            className="input"
            value={toLocalInput(value as string | null)}
            onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : null)}
          />
          {help}
        </div>
      );

    case 'image':
      return (
        <div>
          {label}
          <ImageField value={String(value ?? '')} onChange={onChange} />
          {help}
        </div>
      );

    case 'html':
      return (
        <div>
          {label}
          <HtmlFileField value={String(value ?? '')} onChange={onChange} />
          {help}
        </div>
      );

    case 'socials': {
      const obj = (value && typeof value === 'object' ? value : {}) as Record<string, string>;
      return (
        <div>
          {label}
          <div className="grid gap-3 sm:grid-cols-2">
            {SOCIAL_KEYS.map((k) => (
              <input
                key={k}
                className="input"
                placeholder={`${k[0].toUpperCase()}${k.slice(1)} havolasi`}
                value={obj[k] ?? ''}
                onChange={(e) => onChange({ ...obj, [k]: e.target.value })}
              />
            ))}
          </div>
          {help}
        </div>
      );
    }

    case 'url':
    case 'slug':
    case 'text':
    default:
      return (
        <div>
          {label}
          <input
            id={id}
            type={field.type === 'url' ? 'url' : 'text'}
            className="input"
            value={String(value ?? '')}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
          />
          {help}
        </div>
      );
  }
}

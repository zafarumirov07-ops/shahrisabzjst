'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { saveRecord } from '@/app/admin/actions';
import Icon from '@/components/Icon';
import type { Field, Option, Resource } from '@/lib/admin/resources';
import { DEFAULT_LOCALE, LOCALES, type Locale } from '@/lib/i18n/config';
import { slugify } from '@/lib/utils';
import AttachmentsEditor, { type AttachmentItem } from './AttachmentsEditor';
import { Spinner } from './AdminNav';
import { FieldInput, LangTabs } from './Fields';

type Values = Record<string, unknown>;

export default function ResourceForm({
  resource,
  id,
  initial,
  initialAttachments,
  siteOptions,
  dynamicOptions,
}: {
  resource: Resource;
  id: string | null;
  initial: Values;
  initialAttachments: AttachmentItem[];
  siteOptions: Option[];
  dynamicOptions: Record<string, Option[]>;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Values>(() => {
    const merged: Values = { ...resource.defaults, ...initial };
    if (resource.hasSite && !merged.site) merged.site = siteOptions[0]?.value ?? 'main';
    return merged;
  });
  const [attachments, setAttachments] = useState<AttachmentItem[]>(initialAttachments);
  const [lang, setLang] = useState<Locale>(DEFAULT_LOCALE);
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const autoLangs = Array.isArray(initial.auto_langs) ? (initial.auto_langs as string[]) : [];
  const [pending, startTransition] = useTransition();

  const hasI18n = resource.fields.some((f) => f.type.startsWith('i18n'));
  const listHref = `/admin/r/${resource.key}`;

  const filled = useMemo(() => {
    const out = Object.fromEntries(LOCALES.map((l) => [l, false])) as Record<Locale, boolean>;
    for (const f of resource.fields) {
      if (!f.type.startsWith('i18n')) continue;
      const v = values[f.name] as Partial<Record<Locale, string>> | undefined;
      for (const l of LOCALES) if (v?.[l]?.trim()) out[l] = true;
    }
    return out;
  }, [values, resource.fields]);

  function setField(field: Field, value: unknown) {
    setSaved(false);
    setValues((cur) => {
      const next = { ...cur, [field.name]: value };
      const slugField = resource.fields.find((f) => f.type === 'slug');
      if (slugField && field.name === slugField.from && !slugTouched) {
        const v = value as Partial<Record<Locale, string>> | undefined;
        const src = v?.uz || v?.oz || v?.ru || v?.en || '';
        next[slugField.name] = slugify(src);
      }
      if (field.type === 'slug') setSlugTouched(true);
      return next;
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const result = await saveRecord(
        resource.key,
        id,
        values,
        attachments.map((a) => ({ id: a.id, kind: a.kind, url: a.url, text: a.text })),
        { autoTranslate },
      );
      if (result.error) {
        setError(result.error);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setSaved(true);
      router.push(`${listHref}?saved=${result.warning ?? 1}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-[14px] bg-[var(--ios-red-soft)] px-4 py-3.5 text-[14px] font-medium text-[var(--ios-red)]"
        >
          {error}
        </div>
      )}

      {hasI18n && (
        <div
          className="ios-chrome sticky top-14 z-20 rounded-[14px] px-4 py-3 lg:top-3"
          style={{ border: '0.5px solid var(--line)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[13px] font-semibold text-muted">Matn tili:</span>
              <LangTabs lang={lang} onChange={setLang} filled={filled} />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-[13.5px] font-medium text-fg">Avto tarjima</span>
              <button
                type="button"
                role="switch"
                aria-checked={autoTranslate}
                aria-label="Bo'sh tillarga avto tarjima"
                onClick={() => setAutoTranslate((v) => !v)}
                className="ios-switch"
              >
                <span className="ios-switch-thumb" />
              </button>
            </div>
          </div>
          <p className="mt-2 text-[12px] leading-snug text-muted">
            Bitta tilda yozing, qolganlari avtomatik to‘ldiriladi (kirill — avtomatik o‘giriladi, ru/en — tarjima). Qo‘lda yozganingiz o‘zgarmaydi.
            {autoLangs.length > 0 && <> Avto tarjima: {[...new Set(autoLangs.map((k) => k.split('.')[1]))].join(', ')}.</>}
          </p>
        </div>
      )}

      <div>
        <p className="ios-section-title">Asosiy ma’lumotlar</p>
        <div className="ios-group space-y-5 p-4 sm:p-6">
          {resource.fields.map((f) => (
            <FieldInput
              key={f.name}
              field={f}
              value={values[f.name]}
              onChange={(v) => setField(f, v)}
              lang={lang}
              siteOptions={siteOptions}
              options={dynamicOptions[f.name]}
            />
          ))}
        </div>
      </div>

      {resource.attachments && (
        <div>
          <p className="ios-section-title">{resource.attachments.label}</p>
          <div className="ios-group space-y-3 p-4 sm:p-6">
            <AttachmentsEditor
              config={resource.attachments}
              items={attachments}
              onChange={(a) => {
                setSaved(false);
                setAttachments(a);
              }}
            />
          </div>
        </div>
      )}

      {/* Shaffof saqlash paneli */}
      <div
        className="ios-chrome sticky bottom-[4.75rem] z-20 flex flex-wrap items-center justify-between gap-3 rounded-[14px] px-4 py-3 lg:bottom-4"
        style={{ border: '0.5px solid var(--line)' }}
      >
        <div className="flex items-center gap-2.5">
          <button type="submit" className="btn" disabled={pending}>
            {pending && <Spinner className="h-4 w-4" />}
            {pending ? (autoTranslate && hasI18n ? 'Saqlanmoqda va tarjima…' : 'Saqlanmoqda…') : 'Saqlash'}
          </button>
          <Link href={listHref} className="ios-btn-gray">
            Bekor qilish
          </Link>
        </div>
        {saved && (
          <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ios-green)]">
            <Icon name="check" className="h-4 w-4" strokeWidth={2.6} />
            Saqlandi
          </span>
        )}
      </div>
    </form>
  );
}

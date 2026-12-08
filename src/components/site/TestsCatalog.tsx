'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import { tr, type Locale } from '@/lib/i18n/config';
import type { Dict } from '@/lib/i18n/dictionaries';
import { searchTerms } from '@/lib/search';
import type { TestItem } from '@/lib/types';

function normalizeHay(text: string): string {
  return searchTerms(text).join(' ');
}

export default function TestsCatalog({
  tests,
  locale,
  base,
  dict,
  initialQuery = '',
}: {
  tests: TestItem[];
  locale: Locale;
  base: string;
  dict: Dict;
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);

  const filtered = useMemo(() => {
    const terms = searchTerms(query);
    if (terms.length === 0) return tests;
    return tests.filter((t) => {
      const hay = normalizeHay(
        [
          ...Object.values(t.subject ?? {}),
          ...Object.values(t.description ?? {}),
          t.teacher ?? '',
        ]
          .filter(Boolean)
          .join(' '),
      );
      return terms.every((term) => hay.includes(term));
    });
  }, [tests, query]);

  if (tests.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center text-muted">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface2">
          <Icon name="clipboard" className="h-6 w-6" />
        </span>
        <p>{dict.tests.empty}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative max-w-2xl">
        <label className="relative block">
          <span className="sr-only">{dict.search.title}</span>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={80}
            placeholder={dict.tests.searchPlaceholder}
            className="w-full rounded-full bg-surface py-3 pl-12 pr-10 text-[16px] shadow-ios outline-none ring-1 ring-[var(--line)] focus:ring-2 focus:ring-[var(--accent)]"
          />
        </label>
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={dict.search.clear}
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition hover:bg-surface2 hover:text-fg"
          >
            <Icon name="x" className="h-4 w-4" />
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center text-muted">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface2">
            <Icon name="search" className="h-6 w-6" />
          </span>
          <p>{dict.tests.notFound}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {filtered.map((t) => {
            const href = `${base}/tests/${t.slug}`;
            const subject = tr(t.subject, locale);
            const desc = tr(t.description, locale);
            return (
              <article key={t.id} className="card card-hover group flex flex-col overflow-hidden">
                <Link href={href} className="relative block aspect-[16/9] overflow-hidden bg-surface2">
                  {t.cover_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.cover_url}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div
                      className="relative flex h-full w-full items-center justify-center overflow-hidden text-white"
                      style={{ background: 'var(--card-grad)' }}
                    >
                      <span className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-leaf/20 blur-2xl transition duration-500 group-hover:scale-150" />
                      <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white/12 ring-1 ring-white/20 backdrop-blur">
                        <Icon name="clipboard" className="h-8 w-8 text-leaf" strokeWidth={1.8} />
                      </span>
                    </div>
                  )}
                  <span className="chip absolute left-3 top-3 !bg-black/55 !text-white backdrop-blur">
                    HTML
                  </span>
                </Link>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="line-clamp-2 text-[20px] font-bold leading-snug tracking-tight">
                    <Link href={href} className="hover:text-accent">
                      {subject}
                    </Link>
                  </h2>

                  {t.teacher && (
                    <p className="mt-1.5 flex items-center gap-1.5 truncate text-sm font-medium text-muted">
                      <Icon name="user" className="h-4 w-4 shrink-0" />
                      <span className="truncate">{t.teacher}</span>
                    </p>
                  )}

                  {desc && (
                    <p className="mt-2.5 line-clamp-3 text-[15px] leading-relaxed text-muted">{desc}</p>
                  )}

                  <div className="mt-4 flex flex-wrap gap-2">
                    {t.question_count != null && t.question_count > 0 && (
                      <span className="chip">
                        <Icon name="list" className="h-3.5 w-3.5" />
                        {t.question_count} {dict.tests.questions}
                      </span>
                    )}
                    {t.duration_minutes != null && t.duration_minutes > 0 && (
                      <span className="chip">
                        <Icon name="clock" className="h-3.5 w-3.5" />
                        {t.duration_minutes} {dict.tests.minutes}
                      </span>
                    )}
                    {t.view_count > 0 && (
                      <span className="chip">
                        <Icon name="eye" className="h-3.5 w-3.5" />
                        {t.view_count}
                      </span>
                    )}
                  </div>

                  <div className="mt-auto pt-5">
                    <Link href={href} className="btn w-full">
                      <Icon name="play" className="h-4 w-4" />
                      {dict.tests.start}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

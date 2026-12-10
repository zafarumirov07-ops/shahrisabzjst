import Link from 'next/link';
import Icon, { type IconName } from '@/components/Icon';
import type { IosBadgeColor } from '@/components/admin/AdminNav';
import { allowedSites, requireStaff } from '@/lib/admin/auth';
import { tr } from '@/lib/i18n/config';
import { POST_ADMIN_KEY } from '@/lib/post-kinds';
import type { PostKind } from '@/lib/types';
import { formatDate } from '@/lib/utils';

const SITE_LABEL = { main: 'Asosiy sayt', talimsifati: "Ta'lim sifati" } as const;

export default async function Dashboard() {
  const { supabase, profile } = await requireStaff();
  const sites = allowedSites(profile.role);

  const since = new Date();
  since.setDate(since.getDate() - 29);
  const sinceDay = since.toISOString().slice(0, 10);

  const [published, drafts, scheduled, viewsRes, topRes, recentRes] = await Promise.all([
    supabase.from('posts').select('*', { count: 'exact', head: true }).in('site', sites).eq('status', 'published').lte('published_at', new Date().toISOString()),
    supabase.from('posts').select('*', { count: 'exact', head: true }).in('site', sites).eq('status', 'draft'),
    supabase.from('posts').select('*', { count: 'exact', head: true }).in('site', sites).eq('status', 'published').gt('published_at', new Date().toISOString()),
    supabase.from('page_views_daily').select('site, day, views').in('site', sites).gte('day', sinceDay).order('day', { ascending: true }),
    supabase.from('posts').select('id, site, kind, title, view_count, published_at').in('site', sites).eq('status', 'published').order('view_count', { ascending: false }).limit(8),
    supabase.from('posts').select('id, site, kind, title, status, published_at, created_at').in('site', sites).order('created_at', { ascending: false }).limit(6),
  ]);

  const byDay = new Map<string, number>();
  for (let i = 0; i < 30; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    byDay.set(d.toISOString().slice(0, 10), 0);
  }
  const perSite: Record<string, number> = {};
  for (const row of viewsRes.data ?? []) {
    byDay.set(row.day as string, (byDay.get(row.day as string) ?? 0) + (row.views as number));
    perSite[row.site as string] = (perSite[row.site as string] ?? 0) + (row.views as number);
  }
  const days = Array.from(byDay.entries());
  const max = Math.max(1, ...days.map(([, v]) => v));
  const total = days.reduce((s, [, v]) => s + v, 0);

  const metrics: Array<{ label: string; value: number; icon: IconName; color: IosBadgeColor }> = [
    { label: "E'lon qilingan", value: published.count ?? 0, icon: 'newspaper', color: 'green' },
    { label: 'Qoralamalar', value: drafts.count ?? 0, icon: 'edit', color: 'orange' },
    { label: 'Rejalashtirilgan', value: scheduled.count ?? 0, icon: 'clock', color: 'indigo' },
    { label: 'Tashriflar (30 kun)', value: total, icon: 'chart', color: 'blue' },
  ];

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="ios-large-title">Bosh sahifa</h1>
          <p className="mt-1 text-[14.5px] text-muted">
            Xush kelibsiz{profile.full_name ? `, ${profile.full_name}` : ''} · umumiy ko‘rsatkichlar
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/r/tests/new" className="btn-outline">
            <Icon name="clipboard" className="h-[17px] w-[17px]" />
            Yangi test
          </Link>
          <Link href="/admin/r/posts/new" className="btn">
            <Icon name="plus" className="h-[17px] w-[17px]" strokeWidth={2.4} />
            Yangi post
          </Link>
        </div>
      </div>

      {/* Apple Health uslubidagi ko'rsatkich kartalari */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {metrics.map((c) => (
          <div key={c.label} className="ios-group flex flex-col justify-between p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-[13px] font-semibold text-muted">{c.label}</span>
              <span className={`ios-badge-icon ios-badge-${c.color} !h-7 !w-7`}>
                <Icon name={c.icon} className="h-3.5 w-3.5" strokeWidth={2.1} />
              </span>
            </div>
            <p className="ios-num mt-3 text-[30px] font-bold leading-none tracking-tight text-fg">
              {c.value.toLocaleString('uz-UZ')}
            </p>
          </div>
        ))}
      </div>

      {/* Apple Screen Time uslubidagi 30 kunlik grafik */}
      <section>
        <p className="ios-section-title">Faollik · so‘nggi 30 kun</p>
        <div className="ios-group p-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="ios-num text-[24px] font-bold leading-tight tracking-tight text-fg">
                {total.toLocaleString('uz-UZ')}{' '}
                <span className="text-[14px] font-medium text-muted">tashrif</span>
              </p>
            </div>
            <p className="ios-num text-[12.5px] font-medium text-muted">
              {sites.map((s) => `${SITE_LABEL[s]}: ${(perSite[s] ?? 0).toLocaleString('uz-UZ')}`).join(' · ')}
            </p>
          </div>

          <div className="relative pt-2">
            <div
              className="pointer-events-none absolute inset-x-0 top-2 bottom-6 flex flex-col justify-between"
              aria-hidden="true"
            >
              {[max, Math.round(max / 2), 0].map((tick, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="h-px flex-1 border-t border-dashed border-line" />
                  <span className="ios-num w-8 text-right text-[10.5px] text-muted">{tick}</span>
                </div>
              ))}
            </div>

            <div className="flex h-44 items-end gap-[3px] pr-10 pb-6 sm:gap-1" role="img" aria-label="Kunlik tashriflar diagrammasi">
              {days.map(([day, v]) => (
                <div key={day} className="group relative flex h-full flex-1 items-end">
                  <div
                    className={`w-full rounded-t-[4px] transition duration-150 ${
                      v > 0
                        ? 'bg-accent opacity-85 group-hover:opacity-100'
                        : 'bg-surface2 group-hover:bg-accent'
                    }`}
                    style={{ height: `${v > 0 ? Math.max(6, (v / max) * 100) : 3}%` }}
                  />
                  <span className="ios-num pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-fg px-2 py-0.5 text-[11px] font-semibold text-surface shadow-sm group-hover:block">
                    {day.slice(5)}: {v}
                  </span>
                </div>
              ))}
            </div>

            {days.length >= 3 && (
              <div className="ios-num pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between pr-10 text-[10.5px] text-muted">
                <span>{days[0][0].slice(5)}</span>
                <span>{days[Math.floor(days.length / 2)][0].slice(5)}</span>
                <span>{days[days.length - 1][0].slice(5)}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Ikki ustunli Inset Grouped ro'yxatlar */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <p className="ios-section-title">Eng ko‘p o‘qilgan postlar</p>
          <div className="ios-group ios-group-rows overflow-hidden">
            {(topRes.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">Hozircha ma&apos;lumot yo‘q</p>
            ) : (
              (topRes.data ?? []).map((p, i) => (
                <Link
                  key={p.id as string}
                  href={`/admin/r/${POST_ADMIN_KEY[p.kind as PostKind] ?? 'posts'}/${p.id}`}
                  className="ios-row"
                >
                  <span className="ios-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface2 text-[12px] font-semibold text-muted">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium text-fg">
                    {tr(p.title, 'uz')}
                  </span>
                  <span className="ios-num shrink-0 text-[13.5px] font-semibold text-muted">
                    {(p.view_count as number).toLocaleString('uz-UZ')}
                  </span>
                  <Icon name="chevron-right" className="h-4 w-4 shrink-0 text-muted opacity-55" strokeWidth={2.2} />
                </Link>
              ))
            )}
          </div>
        </section>

        <section>
          <p className="ios-section-title">So‘nggi postlar</p>
          <div className="ios-group ios-group-rows overflow-hidden">
            {(recentRes.data ?? []).length === 0 ? (
              <p className="p-6 text-center text-sm text-muted">Hozircha post yo‘q</p>
            ) : (
              (recentRes.data ?? []).map((p) => (
                <Link
                  key={p.id as string}
                  href={`/admin/r/${POST_ADMIN_KEY[p.kind as PostKind] ?? 'posts'}/${p.id}`}
                  className="ios-row"
                >
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      p.status === 'draft' ? 'bg-[var(--ios-orange)]' : 'bg-[var(--ios-green)]'
                    }`}
                  />
                  <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium text-fg">
                    {tr(p.title, 'uz')}
                  </span>
                  <span className={`chip ios-num shrink-0 ${p.status === 'draft' ? 'ios-chip-orange' : 'ios-chip-gray'}`}>
                    {p.status === 'draft' ? 'Qoralama' : formatDate(p.published_at as string, 'uz')}
                  </span>
                  <Icon name="chevron-right" className="h-4 w-4 shrink-0 text-muted opacity-55" strokeWidth={2.2} />
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

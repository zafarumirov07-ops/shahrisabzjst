import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import ListToolbar from '@/components/admin/ListToolbar';
import SavedToast from '@/components/admin/SavedToast';
import { DeleteButton } from '@/components/admin/SmallClient';
import Icon from '@/components/Icon';
import { allowedSites, requireStaff } from '@/lib/admin/auth';
import { RESOURCES, type Column } from '@/lib/admin/resources';
import { LOCALES, tr } from '@/lib/i18n/config';
import { formatDate, formatDateTime } from '@/lib/utils';

type Row = Record<string, unknown>;

const PAGE_SIZE = 25;
const SITE_OPTIONS = [
  { value: 'main', label: 'Asosiy sayt' },
  { value: 'talimsifati', label: "Ta'lim sifati" },
];

const SITE_LABEL: Record<string, string> = { main: 'Asosiy', talimsifati: "Ta'lim sifati" };
const BADGE_LABEL: Record<string, string> = {
  news: 'Yangilik',
  announcement: "E'lon",
  leadership: 'Rahbariyat',
  responsible: "Mas'ul",
  teacher: "O'qituvchi",
  staff: 'Xodim',
  library: 'Kutubxona',
  resource: 'Resurs',
};

function Cell({ col, row }: { col: Column; row: Row }) {
  const v = row[col.field];
  switch (col.kind) {
    case 'i18n':
      return <span className="font-medium text-fg">{tr(v as never, 'uz') || '—'}</span>;
    case 'site':
      return <span className="chip ios-chip-gray">{SITE_LABEL[String(v)] ?? String(v)}</span>;
    case 'badge':
      return <span className="chip">{BADGE_LABEL[String(v)] ?? String(v)}</span>;
    case 'bool':
      return v ? (
        <span className="chip ios-chip-green">
          <Icon name="check" className="h-3 w-3" strokeWidth={2.8} />
          Ha
        </span>
      ) : (
        <span className="chip ios-chip-gray">Yo‘q</span>
      );
    case 'date':
      return <span className="ios-num whitespace-nowrap text-muted">{v ? formatDate(String(v), 'uz') : '—'}</span>;
    case 'number':
      return <span className="ios-num text-muted">{v == null ? '—' : Number(v).toLocaleString('uz-UZ')}</span>;
    case 'poststatus': {
      if (row.status === 'draft') return <span className="chip ios-chip-orange">Qoralama</span>;
      const at = row.published_at ? new Date(String(row.published_at)) : null;
      if (at && at.getTime() > Date.now()) {
        return (
          <span className="chip" title={formatDateTime(at, 'uz')}>
            Rejalashtirilgan
          </span>
        );
      }
      return <span className="chip ios-chip-green">E&apos;lon qilingan</span>;
    }
    default:
      return <span className="text-fg">{v == null || v === '' ? '—' : String(v)}</span>;
  }
}

export default async function ResourceList({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { resource: key } = await params;
  const sp = await searchParams;
  const res = RESOURCES[key];
  if (!res) notFound();

  const one = (k: string) => (typeof sp[k] === 'string' ? (sp[k] as string) : '');
  const { supabase, profile } = await requireStaff();
  const sites = allowedSites(profile.role);
  if (res.mainOnly && !sites.includes('main')) redirect('/admin');

  const primary = res.columns[0];
  const restCols = res.columns.slice(1);
  const q = one('q').trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(one('page'), 10) || 1);
  const filterDefs = res.filters ?? [];
  const values: Record<string, string> = {};
  for (const f of [...filterDefs, { field: 'site' }]) if (one(f.field)) values[f.field] = one(f.field);

  const cols = new Set<string>(['id', ...res.columns.map((c) => c.field)]);
  if (res.columns.some((c) => c.kind === 'poststatus')) {
    cols.add('status');
    cols.add('published_at');
  }

  let query = supabase
    .from(res.table)
    .select([...cols].join(','), { count: 'exact' })
    .order(res.orderBy.column, { ascending: res.orderBy.ascending });
  if (res.scope) query = query.in(res.scope.field, res.scope.values);
  if (res.hasSite) {
    const chosen = values.site && sites.includes(values.site as 'main' | 'talimsifati') ? [values.site] : sites;
    query = query.in('site', chosen);
  }
  for (const f of filterDefs) {
    if (values[f.field] && f.options.some((o) => o.value === values[f.field])) query = query.eq(f.field, values[f.field]);
  }
  if (q) {
    const pattern = `%${q.replace(/[%,()*\]/g, ' ').replace(/[ʻʼ‘’`´']/g, '_')}%`;
    query =
      primary.kind === 'i18n'
        ? query.or(LOCALES.map((l) => `${primary.field}->>${l}.ilike.${pattern}`).join(','))
        : query.ilike(primary.field, pattern);
  }
  const from = (page - 1) * PAGE_SIZE;
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1);
  const rows = (data ?? []) as unknown as Row[];
  const total = count ?? rows.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (p: number) => {
    const u = new URLSearchParams();
    if (q) u.set('q', q);
    for (const [k, v] of Object.entries(values)) u.set(k, v);
    if (p > 1) u.set('page', String(p));
    const qs = u.toString();
    return `/admin/r/${res.key}${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="space-y-5">
      <SavedToast />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h1 className="ios-large-title">{res.plural}</h1>
          <span className="ios-num chip ios-chip-gray">{total}</span>
        </div>
        <Link href={`/admin/r/${res.key}/new`} className="btn">
          <Icon name="plus" className="h-[17px] w-[17px]" strokeWidth={2.4} />
          Yangi qo‘shish
        </Link>
      </div>

      <ListToolbar
        q={q}
        values={values}
        filters={filterDefs}
        siteOptions={res.hasSite ? SITE_OPTIONS.filter((o) => sites.includes(o.value as 'main' | 'talimsifati')) : []}
      />

      {error && (
        <p className="rounded-[12px] bg-[var(--ios-red-soft)] px-4 py-3 text-sm font-medium text-[var(--ios-red)]">
          {error.message}
        </p>
      )}

      {rows.length === 0 ? (
        <div className="ios-group flex flex-col items-center gap-2 px-6 py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface2 text-muted">
            <Icon name="folder" className="h-6 w-6" />
          </span>
          <p className="text-[15px] font-semibold text-fg">
            {q || Object.keys(values).length ? 'Hech narsa topilmadi' : 'Hozircha bo‘sh'}
          </p>
          <p className="max-w-sm text-[13.5px] text-muted">
            {q || Object.keys(values).length
              ? 'Qidiruv so‘zini yoki filtrlarni o‘zgartirib ko‘ring.'
              : 'Yangi yozuv yaratish uchun yuqoridagi “Yangi qo‘shish” tugmasini bosing.'}
          </p>
        </div>
      ) : (
        <>
          {/* Mobil (< md): Apple iOS Inset Grouped ro'yxat */}
          <div className="ios-group ios-group-rows overflow-hidden md:hidden">
            {rows.map((row) => {
              const label = String(
                primary.kind === 'i18n' ? tr(row[primary.field] as never, 'uz') : row[primary.field] ?? '',
              );
              return (
                <div key={String(row.id)} className="px-4 py-3.5">
                  <Link href={`/admin/r/${res.key}/${row.id}`} className="flex items-start justify-between gap-2">
                    <span className="text-[15.5px] font-semibold leading-snug text-fg">{label || '—'}</span>
                    <Icon name="chevron-right" className="mt-0.5 h-4 w-4 shrink-0 text-muted opacity-55" strokeWidth={2.2} />
                  </Link>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                    {restCols.map((c) => (
                      <Cell key={c.field} col={c} row={row} />
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center justify-end gap-1">
                    <Link
                      href={`/admin/r/${res.key}/${row.id}`}
                      className="rounded-[9px] px-2.5 py-1 text-[13.5px] font-semibold text-accent hover:bg-[var(--accent-soft)]"
                    >
                      Tahrirlash
                    </Link>
                    <DeleteButton resourceKey={res.key} id={String(row.id)} label={label} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop (md+): Apple iOS Inset Grouped jadval */}
          <div className="ios-group hidden overflow-x-auto md:block">
            <table className="w-full min-w-[40rem] text-left text-[14px]">
              <thead
                className="text-[11.5px] font-semibold uppercase tracking-wider text-muted"
                style={{ borderBottom: '0.5px solid var(--line)' }}
              >
                <tr>
                  {res.columns.map((c) => (
                    <th key={c.field} className="px-4 py-3 font-semibold">
                      {c.label}
                    </th>
                  ))}
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const label = String(
                    primary.kind === 'i18n' ? tr(row[primary.field] as never, 'uz') : row[primary.field] ?? '',
                  );
                  return (
                    <tr
                      key={String(row.id)}
                      className="transition-colors hover:bg-surface2/60"
                      style={idx > 0 ? { borderTop: '0.5px solid var(--line)' } : undefined}
                    >
                      {res.columns.map((c) => (
                        <td key={c.field} className="px-4 py-3 align-middle">
                          <Cell col={c} row={row} />
                        </td>
                      ))}
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/admin/r/${res.key}/${row.id}`}
                          className="mr-1 rounded-[9px] px-2.5 py-1 text-[13.5px] font-semibold text-accent transition hover:bg-[var(--accent-soft)]"
                        >
                          Tahrirlash
                        </Link>
                        <DeleteButton resourceKey={res.key} id={String(row.id)} label={label} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {pages > 1 && (
        <nav className="flex items-center justify-between gap-3 text-sm" aria-label="Sahifalar">
          {page > 1 ? (
            <Link href={href(page - 1)} className="ios-btn-gray">
              <Icon name="chevron-left" className="h-4 w-4" strokeWidth={2.2} />
              Oldingi
            </Link>
          ) : (
            <span />
          )}
          <span className="ios-num text-[13.5px] font-semibold text-muted">
            {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={href(page + 1)} className="ios-btn-gray">
              Keyingi
              <Icon name="chevron-right" className="h-4 w-4" strokeWidth={2.2} />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

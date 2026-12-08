-- =====================================================================
-- 2026-12-09: HTML onlayn testlar bo'limi (public.tests, 'tests' bucket,
--             track_test_view RPC va search_content ga qo'shish)
-- Qayta ishga tushirish xavfsiz (idempotent).
-- =====================================================================

-- ---------- Jadval: public.tests ----------
create table if not exists public.tests (
  id uuid primary key default gen_random_uuid(),
  site text not null default 'main' check (site in ('main', 'talimsifati')),
  slug text not null,
  subject jsonb not null default '{}'::jsonb,
  description jsonb not null default '{}'::jsonb,
  teacher text,
  question_count int,
  duration_minutes int,
  html_path text not null,
  cover_url text,
  sort_order int not null default 0,
  published boolean not null default true,
  view_count bigint not null default 0,
  auto_langs text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (site, slug)
);

create index if not exists tests_public_idx
  on public.tests (site, published, sort_order, created_at desc);

drop trigger if exists tests_updated_at on public.tests;
create trigger tests_updated_at before update on public.tests
  for each row execute function public.set_updated_at();

drop trigger if exists tests_audit on public.tests;
create trigger tests_audit after insert or update or delete on public.tests
  for each row execute function public.audit_trigger();

-- ---------- RLS ----------
alter table public.tests enable row level security;

drop policy if exists "tests: ommaviy o'qish" on public.tests;
create policy "tests: ommaviy o'qish" on public.tests
  for select
  using (published);

-- ---------- Statistika RPC ----------
create or replace function public.track_test_view(p_test_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.tests
  set view_count = view_count + 1
  where id = p_test_id and published = true;
end $$;

grant execute on function public.track_test_view(uuid) to anon, authenticated;

-- ---------- Storage: 'tests' (yopiq bucket, faqat HTML) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'tests',
  'tests',
  false,
  52428800,
  array['text/html', 'application/xhtml+xml']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------- Qidiruv: tests ham qo'shildi ----------
create or replace function public.search_content(
  p_site text,
  p_terms text[],
  p_types text[] default null,
  p_limit int default 20,
  p_offset int default 0
)
returns table (
  type text, id uuid, slug text, title jsonb, snippet jsonb,
  cover_url text, at timestamptz, total bigint
)
language sql stable security invoker
set search_path = ''
as $$
  with terms as (
    select public.search_norm(t) as t from unnest(p_terms) as t where length(trim(t)) > 0
  ),
  docs as (
    select p.kind as type, p.id, p.slug, p.title, p.excerpt as snippet, p.cover_url,
           p.published_at as at,
           public.search_norm(public.i18n_text(p.title)) as head,
           public.search_norm(public.i18n_text(p.title) || ' ' || public.i18n_text(p.excerpt) || ' ' || public.i18n_text(p.body) || ' ' || coalesce(p.author, '')) as hay
    from public.posts p
    where p.site = p_site and p.status = 'published' and p.published_at <= now()
    union all
    select 'event', e.id, coalesce(e.slug, e.id::text), e.title, e.description, e.cover_url, e.starts_at,
           public.search_norm(public.i18n_text(e.title)),
           public.search_norm(public.i18n_text(e.title) || ' ' || public.i18n_text(e.description) || ' ' || public.i18n_text(e.location))
    from public.events e where e.site = p_site and e.published
    union all
    select 'album', a.id, a.slug, a.title, a.description, a.cover_url, a.published_at,
           public.search_norm(public.i18n_text(a.title)),
           public.search_norm(public.i18n_text(a.title) || ' ' || public.i18n_text(a.description))
    from public.albums a where a.site = p_site and a.published and a.published_at <= now()
    union all
    select 'program', g.id, g.slug, g.name, g.description, g.cover_url, g.created_at,
           public.search_norm(public.i18n_text(g.name)),
           public.search_norm(public.i18n_text(g.name) || ' ' || public.i18n_text(g.description) || ' ' || public.i18n_text(g.body))
    from public.programs g where p_site = 'main' and g.published
    union all
    select 'page', s.id, s.slug, s.title, '{}'::jsonb, null, s.updated_at,
           public.search_norm(public.i18n_text(s.title)),
           public.search_norm(public.i18n_text(s.title) || ' ' || public.i18n_text(s.body))
    from public.pages s where s.site = p_site and s.published
    union all
    select 'test', t.id, t.slug, t.subject, t.description, t.cover_url, t.created_at,
           public.search_norm(public.i18n_text(t.subject)),
           public.search_norm(public.i18n_text(t.subject) || ' ' || public.i18n_text(t.description) || ' ' || coalesce(t.teacher, ''))
    from public.tests t where t.site = p_site and t.published
  ),
  hits as (
    select d.*,
           count(*) over () as total
    from docs d
    where (p_types is null or d.type = any (p_types))
      and not exists (select 1 from terms where d.hay not like '%' || replace(replace(terms.t, '%', ''), '_', '') || '%')
      and exists (select 1 from terms)
  )
  select type, id, slug, title, snippet, cover_url, at, total
  from hits
  order by (case when not exists (select 1 from terms where head not like '%' || replace(replace(terms.t, '%', ''), '_', '') || '%') then 0 else 1 end),
           at desc nulls last
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

grant execute on function public.search_content(text, text[], text[], int, int) to anon, authenticated;

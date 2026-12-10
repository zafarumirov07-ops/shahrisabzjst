'use client';

import Link, { useLinkStatus } from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { signOut } from '@/app/admin/actions';
import Icon, { type IconName } from '@/components/Icon';

export type IosBadgeColor =
  | 'blue'
  | 'green'
  | 'red'
  | 'orange'
  | 'indigo'
  | 'purple'
  | 'teal'
  | 'cyan'
  | 'pink'
  | 'gray';

export type AdminNavLink = {
  href: string;
  label: string;
  icon: IconName;
  color: IosBadgeColor;
};

export type AdminNavGroup = {
  title: string;
  links: AdminNavLink[];
};

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function SidebarIcon({ icon, color, active }: { icon: IconName; color: IosBadgeColor; active: boolean }) {
  const { pending } = useLinkStatus();
  return (
    <span
      className={`ios-badge-icon ${active ? 'bg-white/25 text-white' : `ios-badge-${color}`}`}
    >
      {pending ? (
        <Spinner className="h-4 w-4 text-white" />
      ) : (
        <Icon name={icon} className="h-4 w-4" strokeWidth={2} />
      )}
    </span>
  );
}

function TabIcon({ icon, active }: { icon: IconName; active: boolean }) {
  const { pending } = useLinkStatus();
  return pending ? (
    <Spinner className="h-[22px] w-[22px] text-accent" />
  ) : (
    <Icon name={icon} className="h-[22px] w-[22px]" strokeWidth={active ? 2.1 : 1.75} />
  );
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop / iPadOS (lg+): bo'limlarga ajratilgan Apple Settings uslubidagi yon menyu. */
export default function AdminNav({ groups }: { groups: AdminNavGroup[] }) {
  const pathname = usePathname() || '';
  return (
    <nav className="hidden space-y-5 px-3 pb-5 lg:block" aria-label="Admin">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="ios-section-title">{group.title}</p>
          <div className="space-y-0.5">
            {group.links.map((l) => {
              const active = isActive(pathname, l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-[14.5px] font-medium transition ${
                    active
                      ? 'bg-accent text-white shadow-sm'
                      : 'text-fg hover:bg-surface2 active:opacity-80'
                  }`}
                >
                  <SidebarIcon icon={l.icon} color={l.color} active={active} />
                  <span className="min-w-0 flex-1 truncate">{l.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Mobil (< lg): haqiqiy iPhone pastki Tab Bar + "Menyu" Bottom Sheet. */
export function AdminMobileTabBar({
  groups,
  siteLinks,
  accountLabel,
  roleLabel,
}: {
  groups: AdminNavGroup[];
  siteLinks: Array<{ href: string; label: string }>;
  accountLabel: string;
  roleLabel: string;
}) {
  const pathname = usePathname() || '';
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const allLinks = groups.flatMap((g) => g.links);
  const primaryHrefs = ['/admin', '/admin/r/posts', '/admin/r/tests', '/admin/media'];
  const primaryTabs = primaryHrefs
    .map((h) => allLinks.find((l) => l.href === h))
    .filter((l): l is AdminNavLink => Boolean(l));

  const SHORT_LABEL: Record<string, string> = {
    '/admin': 'Asosiy',
    '/admin/r/posts': 'Postlar',
    '/admin/r/tests': 'Testlar',
    '/admin/media': 'Media',
  };

  const moreActive = !primaryTabs.some((t) => isActive(pathname, t.href));

  return (
    <>
      <nav
        aria-label="Mobil navigatsiya"
        className="ios-chrome fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 lg:hidden"
        style={{
          borderTop: '0.5px solid var(--line)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {primaryTabs.map((tab) => {
          const active = isActive(pathname, tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] font-medium transition active:opacity-70 ${
                active ? 'text-accent' : 'text-muted'
              }`}
            >
              <TabIcon icon={tab.icon} active={active} />
              <span className="truncate">{SHORT_LABEL[tab.href] ?? tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10.5px] font-medium transition active:opacity-70 ${
            open || moreActive ? 'text-accent' : 'text-muted'
          }`}
        >
          <Icon name="more" className="h-[22px] w-[22px]" strokeWidth={2} />
          <span>Menyu</span>
        </button>
      </nav>

      {open &&
        mounted &&
        createPortal(
          <div
            className="fixed inset-0 z-[110] flex items-end bg-black/45 backdrop-blur-[2px] lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Admin menyusi"
            onClick={() => setOpen(false)}
          >
            <div
              className="ios-sheet flex max-h-[86dvh] w-full flex-col overflow-hidden"
              style={{ background: 'var(--bg)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center pt-2.5 pb-2">
                <span className="h-1.5 w-10 rounded-full bg-line" />
              </div>
              <div className="flex items-center justify-between px-4 pb-3">
                <div>
                  <p className="text-[17px] font-bold text-fg">Bo‘limlar</p>
                  <p className="text-xs text-muted">
                    {accountLabel} · {roleLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-surface2 text-fg"
                  aria-label="Yopish"
                >
                  <Icon name="x" className="h-4 w-4" strokeWidth={2.2} />
                </button>
              </div>

              <div
                className="flex-1 space-y-5 overflow-y-auto px-4 pb-8 pt-1"
                style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}
              >
                {groups.map((group) => (
                  <div key={group.title}>
                    <p className="ios-section-title">{group.title}</p>
                    <div className="ios-group ios-group-rows overflow-hidden">
                      {group.links.map((l) => {
                        const active = isActive(pathname, l.href);
                        return (
                          <Link
                            key={l.href}
                            href={l.href}
                            onClick={() => setOpen(false)}
                            className="ios-row"
                          >
                            <span className={`ios-badge-icon ios-badge-${l.color}`}>
                              <Icon name={l.icon} className="h-4 w-4" strokeWidth={2} />
                            </span>
                            <span className={`min-w-0 flex-1 text-[15.5px] ${active ? 'font-semibold text-accent' : 'font-medium text-fg'}`}>
                              {l.label}
                            </span>
                            {active ? (
                              <Icon name="check" className="h-4 w-4 shrink-0 text-accent" strokeWidth={2.5} />
                            ) : (
                              <Icon name="chevron-right" className="h-4 w-4 shrink-0 text-muted opacity-60" strokeWidth={2.2} />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {siteLinks.length > 0 && (
                  <div>
                    <p className="ios-section-title">Sayt</p>
                    <div className="ios-group ios-group-rows overflow-hidden">
                      {siteLinks.map((s) => (
                        <a
                          key={s.href}
                          href={s.href}
                          target="_blank"
                          rel="noreferrer"
                          className="ios-row"
                        >
                          <span className="ios-badge-icon ios-badge-blue">
                            <Icon name="globe" className="h-4 w-4" strokeWidth={2} />
                          </span>
                          <span className="min-w-0 flex-1 text-[15.5px] font-medium text-fg">{s.label}</span>
                          <Icon name="arrow-up-right" className="h-4 w-4 shrink-0 text-muted" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <form action={signOut}>
                  <button type="submit" className="ios-btn-danger w-full !py-3 text-[15.5px]">
                    <Icon name="logout" className="h-[18px] w-[18px]" />
                    Chiqish
                  </button>
                </form>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

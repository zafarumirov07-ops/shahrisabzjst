import type { ReactNode } from 'react';
import { signOut } from '@/app/admin/actions';
import AdminNav, { AdminMobileTabBar, type AdminNavGroup } from '@/components/admin/AdminNav';
import AdminThemeToggle from '@/components/admin/AdminThemeToggle';
import Icon from '@/components/Icon';
import { LogoMark } from '@/components/site/Header';
import { allowedSites, getSessionProfile, isStaffRole } from '@/lib/admin/auth';
import { ROLE_LABELS } from '@/lib/admin/roles';
import { siteUrl } from '@/lib/site';

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const { profile } = await getSessionProfile();
  const staff = isStaffRole(profile.role);
  const sites = allowedSites(profile.role);
  const hasMain = sites.includes('main');

  const groups: AdminNavGroup[] = [
    {
      title: 'Umumiy',
      links: [{ href: '/admin', label: 'Bosh sahifa', icon: 'grid', color: 'blue' }],
    },
  ];

  if (staff) {
    groups.push({
      title: 'Kontent',
      links: [
        { href: '/admin/r/posts', label: 'Postlar', icon: 'newspaper', color: 'red' },
        { href: '/admin/r/library', label: 'Elektron kutubxona', icon: 'book', color: 'orange' },
        { href: '/admin/r/digital', label: "Raqamli ta'lim resurslari", icon: 'globe', color: 'indigo' },
        { href: '/admin/r/tests', label: 'Onlayn testlar', icon: 'clipboard', color: 'green' },
        { href: '/admin/r/events', label: 'Tadbirlar', icon: 'calendar', color: 'pink' },
        { href: '/admin/r/albums', label: 'Galereya', icon: 'image', color: 'purple' },
      ],
    });

    groups.push({
      title: 'Tashkilot',
      links: [
        { href: '/admin/r/staff', label: 'Jamoa', icon: 'users', color: 'teal' },
        ...(hasMain
          ? [
              { href: '/admin/r/programs', label: "Yo'nalishlar", icon: 'graduation' as const, color: 'blue' as const },
              { href: '/admin/r/departments', label: "Bo'limlar", icon: 'building' as const, color: 'cyan' as const },
            ]
          : []),
        { href: '/admin/r/pages', label: 'Sahifalar', icon: 'file', color: 'gray' },
      ],
    });

    groups.push({
      title: 'Tizim',
      links: [
        { href: '/admin/media', label: 'Media kutubxonasi', icon: 'folder', color: 'blue' },
        { href: '/admin/settings', label: 'Sayt sozlamalari', icon: 'info', color: 'gray' },
        ...(profile.role === 'super_admin'
          ? [{ href: '/admin/audit', label: 'Tahrir tarixi', icon: 'history' as const, color: 'orange' as const }]
          : []),
      ],
    });
  }

  const siteLinks = sites.map((s) => ({
    href: siteUrl(s, 'uz'),
    label: s === 'main' ? 'Asosiy saytni ko‘rish' : 'Ta’lim sifati saytini ko‘rish',
  }));

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop / iPadOS: shaffof yon menyu */}
      <aside
        className="ios-sidebar hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[272px] lg:shrink-0 lg:flex-col"
        style={{ borderRight: '0.5px solid var(--line)' }}
      >
        <div className="flex items-center justify-between gap-2 px-4 py-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[11px] bg-surface shadow-sm ring-1 ring-black/5">
              <LogoMark className="h-9 w-9" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[15px] font-bold tracking-tight text-fg">Admin panel</p>
              <p className="truncate text-[12px] text-muted">{ROLE_LABELS[profile.role]}</p>
            </div>
          </div>
          <AdminThemeToggle />
        </div>

        <div className="flex-1 overflow-y-auto pt-1">
          <AdminNav groups={groups} />
        </div>

        <div className="space-y-2.5 px-3 py-3.5 text-sm" style={{ borderTop: '0.5px solid var(--line)' }}>
          {siteLinks.map((s) => (
            <a
              key={s.href}
              href={s.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between rounded-[10px] px-2.5 py-1.5 text-[13.5px] font-medium text-accent transition hover:bg-surface2"
            >
              <span className="truncate">{s.label}</span>
              <Icon name="arrow-up-right" className="h-3.5 w-3.5 shrink-0" />
            </a>
          ))}
          <div className="flex items-center justify-between gap-2 px-2.5 pt-1">
            <span className="truncate text-xs font-medium text-muted" title={profile.email ?? ''}>
              {profile.email}
            </span>
            <form action={signOut}>
              <button type="submit" className="ios-btn-danger !rounded-[9px] !px-2.5 !py-1 text-xs">
                <Icon name="logout" className="h-3.5 w-3.5" />
                Chiqish
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Mobil (< lg): shaffof iOS yuqori navigatsiya paneli */}
        <header
          className="ios-chrome sticky top-0 z-30 flex items-center justify-between gap-3 px-4 py-2.5 lg:hidden"
          style={{ borderBottom: '0.5px solid var(--line)' }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[9px] bg-surface ring-1 ring-black/5">
              <LogoMark className="h-7 w-7" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-[15px] font-bold tracking-tight text-fg">Admin panel</p>
              <p className="truncate text-[11px] text-muted">{ROLE_LABELS[profile.role]}</p>
            </div>
          </div>
          <AdminThemeToggle />
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {staff ? (
            children
          ) : (
            <div className="ios-group p-8 text-center">
              <h1 className="text-xl font-bold">Ruxsat kutilmoqda</h1>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Hisobingiz ({profile.email}) yaratilgan, lekin hali rol berilmagan. Bosh admin sizga huquq berganidan keyin sahifani yangilang.
              </p>
            </div>
          )}
        </main>
      </div>

      {staff && (
        <AdminMobileTabBar
          groups={groups}
          siteLinks={siteLinks}
          accountLabel={profile.email ?? 'admin'}
          roleLabel={ROLE_LABELS[profile.role]}
        />
      )}
    </div>
  );
}

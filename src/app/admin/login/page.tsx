import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AdminThemeToggle from '@/components/admin/AdminThemeToggle';
import { LoginForm } from '@/components/admin/SmallClient';
import { LogoMark } from '@/components/site/Header';
import { adminLoginConfigured, readSession } from '@/lib/admin/session';
import { adminDbConfigured } from '@/lib/supabase/admin';

export const metadata: Metadata = { title: 'Kirish' };

export default async function LoginPage() {
  const configured = adminLoginConfigured() && adminDbConfigured();
  if (configured && (await readSession())) redirect('/admin');

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center p-5">
      <div className="fixed right-4 top-4 z-10">
        <AdminThemeToggle />
      </div>

      <div className="w-full max-w-[360px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <div className="flex h-[76px] w-[76px] items-center justify-center overflow-hidden rounded-[22px] bg-surface shadow-sm ring-1 ring-black/5">
            <LogoMark className="h-[68px] w-[68px]" />
          </div>
          <h1 className="mt-5 text-[28px] font-bold tracking-tight text-fg">Admin panel</h1>
          <p className="mt-1.5 max-w-[280px] text-[14px] leading-snug text-muted">
            Shahrisabz Abu Ali ibn Sino nomidagi jamoat salomatligi texnikumi
          </p>
        </div>

        {configured ? (
          <LoginForm />
        ) : (
          <div className="ios-group p-4 text-[13.5px] leading-relaxed text-[var(--ios-orange)]">
            <p className="font-semibold">Admin kirishi sozlanmagan.</p>
            <p className="mt-1 text-muted">
              Vercel → Settings → Environment Variables bo‘limida <code>ADMIN_LOGIN</code>, <code>ADMIN_PASSWORD</code> va{' '}
              <code>SUPABASE_SECRET_KEY</code> ni kiriting, so‘ng Redeploy qiling.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

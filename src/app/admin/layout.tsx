import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../globals.css';
import './admin-ios.css';
import { sans } from '@/lib/fonts';

export const metadata: Metadata = {
  title: { default: 'Admin panel', template: '%s | Admin panel' },
  robots: { index: false, follow: false },
};

// Admin panel doim sessiyaga bog'liq, shuning uchun keshlanmaydi
export const dynamic = 'force-dynamic';
// Saqlash paytida avto tarjima biroz vaqt olishi mumkin
export const maxDuration = 60;

// Sahifa chizilishidan oldin saqlangan Light/Dark mavzuni qo'llaydi (miltillashsiz)
const adminThemeScript = `(function(){try{var t=localStorage.getItem('admin_theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.setAttribute('data-admin-theme','dark');}catch(_){}})();`;

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="uz" data-admin-ios="1" className={sans.variable} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <script dangerouslySetInnerHTML={{ __html: adminThemeScript }} />
      </head>
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}

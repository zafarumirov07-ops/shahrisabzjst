'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from '@/components/Icon';
import type { Dict } from '@/lib/i18n/dictionaries';
import { TEST_SANDBOX_FLAGS } from '@/lib/tests-html';

export default function TestRunner({
  src,
  backHref,
  subject,
  teacher,
  questionCount,
  durationMinutes,
  dict,
}: {
  src: string;
  backHref: string;
  subject: string;
  teacher?: string | null;
  questionCount?: number | null;
  durationMinutes?: number | null;
  dict: Dict;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [runKey, setRunKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Mobil ekranlarda (< 768px) ichma-ich skroll muammosini yo'qotish uchun
  // test avtomatik to'liq ekranli ilova rejimida ochiladi.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const immersive = isMobile || fullscreen;

  // To'liq ekranli rejimda tashqi sahifa skrollini to'xtatish (iOS/Android da silliq ishlashi uchun)
  useEffect(() => {
    if (!immersive) return;
    const prevOverflow = document.body.style.overflow;
    const prevOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overscrollBehavior = prevOverscroll;
    };
  }, [immersive]);

  useEffect(() => {
    function onFsChange() {
      if (!document.fullscreenElement) setFullscreen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && fullscreen) {
        setFullscreen(false);
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        }
      }
    }
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen]);

  async function toggleFullscreen() {
    if (fullscreen) {
      setFullscreen(false);
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      return;
    }
    setFullscreen(true);
    const el = wrapRef.current;
    if (el?.requestFullscreen) {
      try {
        await el.requestFullscreen();
      } catch {
        // CSS to'liq ekran rejimi baribir ishlaydi (iPhone/iPad Safari uchun ham)
      }
    }
  }

  function restart() {
    setLoaded(false);
    setRunKey((k) => k + 1);
  }

  return (
    <div
      ref={wrapRef}
      className={
        immersive
          ? 'fixed inset-0 z-[120] flex h-[100dvh] w-full flex-col bg-page'
          : 'container-page py-5 sm:py-7'
      }
      style={
        immersive
          ? {
              paddingTop: 'env(safe-area-inset-top, 0px)',
            }
          : undefined
      }
    >
      {/* Mobil va Fullscreen uchun ixcham ilova satri */}
      {immersive ? (
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-line bg-surface px-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            {isMobile ? (
              <Link
                href={backHref}
                aria-label={dict.tests.title}
                className="inline-flex h-9 shrink-0 items-center gap-0.5 rounded-full px-2 text-[14.5px] font-semibold text-accent transition active:bg-surface2"
              >
                <Icon name="chevron-left" className="h-5 w-5" strokeWidth={2.3} />
                <span>{dict.common.back}</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void toggleFullscreen()}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-surface2 px-3 text-xs font-semibold text-fg transition hover:opacity-80"
              >
                <Icon name="x" className="h-4 w-4" />
                {dict.tests.exitFullscreen}
              </button>
            )}
            <h1 className="min-w-0 truncate text-[14.5px] font-bold tracking-tight text-fg sm:text-[15.5px]">
              {subject}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {questionCount != null && questionCount > 0 && (
              <span className="hidden rounded-full bg-surface2 px-2.5 py-1 text-[11.5px] font-semibold text-muted min-[430px]:inline-flex">
                {questionCount} {dict.tests.questions}
              </span>
            )}
            <button
              type="button"
              onClick={restart}
              aria-label={dict.tests.restart}
              title={dict.tests.restart}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-surface2 text-fg transition hover:text-accent active:scale-95"
            >
              <Icon name="refresh" className="h-[17px] w-[17px]" />
            </button>
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={dict.tests.openNewTab}
              title={dict.tests.openNewTab}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-[var(--accent-fg)] transition hover:opacity-90 active:scale-95"
            >
              <Icon name="arrow-up-right" className="h-[17px] w-[17px]" strokeWidth={2.2} />
            </a>
          </div>
        </div>
      ) : (
        /* Desktop standart sarlavha */
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Link href={backHref} className="link inline-flex items-center text-[15px] font-medium">
              <Icon name="chevron-left" className="h-5 w-5" strokeWidth={2.2} />
              {dict.tests.title}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{subject}</h1>
              {teacher && <span className="chip">{teacher}</span>}
              {questionCount != null && questionCount > 0 && (
                <span className="chip">
                  <Icon name="list" className="h-3.5 w-3.5" />
                  {questionCount} {dict.tests.questions}
                </span>
              )}
              {durationMinutes != null && durationMinutes > 0 && (
                <span className="chip">
                  <Icon name="clock" className="h-3.5 w-3.5" />
                  {durationMinutes} {dict.tests.minutes}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={restart} className="btn-outline !px-4 !py-2 text-sm">
              <Icon name="refresh" className="h-4 w-4" />
              {dict.tests.restart}
            </button>
            <button type="button" onClick={() => void toggleFullscreen()} className="btn-outline !px-4 !py-2 text-sm">
              <Icon name="maximize" className="h-4 w-4" />
              {dict.tests.fullscreen}
            </button>
            <a href={src} target="_blank" rel="noopener noreferrer" className="btn !px-4 !py-2 text-sm">
              {dict.tests.openNewTab}
              <Icon name="arrow-up-right" className="h-4 w-4" strokeWidth={2.2} />
            </a>
          </div>
        </div>
      )}

      <div
        className={
          immersive
            ? 'relative min-h-0 flex-1 overflow-hidden bg-white'
            : 'card relative h-[calc(100dvh-13rem)] min-h-[600px] overflow-hidden'
        }
        style={immersive ? undefined : { border: '1px solid var(--line)' }}
      >
        {!loaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-surface text-muted">
            <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-[var(--accent-soft)] border-t-[var(--accent)]" />
            <p className="text-sm font-medium">{dict.tests.loading}</p>
          </div>
        )}
        <iframe
          key={runKey}
          src={src}
          title={subject}
          sandbox={TEST_SANDBOX_FLAGS}
          onLoad={() => setLoaded(true)}
          className="block h-full w-full border-0 bg-white"
        />
      </div>
    </div>
  );
}

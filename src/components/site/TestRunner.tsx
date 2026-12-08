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

  useEffect(() => {
    function onFsChange() {
      setFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  async function toggleFullscreen() {
    const el = wrapRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        window.open(src, '_blank', 'noopener,noreferrer');
      }
    } catch {
      window.open(src, '_blank', 'noopener,noreferrer');
    }
  }

  function restart() {
    setLoaded(false);
    setRunKey((k) => k + 1);
  }

  return (
    <div
      ref={wrapRef}
      className={fullscreen ? 'flex h-screen flex-col bg-page p-2 sm:p-3' : 'container-page py-5 sm:py-7'}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          {!fullscreen && (
            <Link href={backHref} className="link inline-flex items-center text-[15px] font-medium">
              <Icon name="chevron-left" className="h-5 w-5" strokeWidth={2.2} />
              {dict.tests.title}
            </Link>
          )}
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
            <Icon name={fullscreen ? 'x' : 'maximize'} className="h-4 w-4" />
            {fullscreen ? dict.tests.exitFullscreen : dict.tests.fullscreen}
          </button>
          <a href={src} target="_blank" rel="noopener noreferrer" className="btn !px-4 !py-2 text-sm">
            {dict.tests.openNewTab}
            <Icon name="arrow-up-right" className="h-4 w-4" strokeWidth={2.2} />
          </a>
        </div>
      </div>

      <div
        className={`card relative overflow-hidden ${
          fullscreen ? 'min-h-0 flex-1' : 'h-[calc(100dvh-13rem)] min-h-[600px]'
        }`}
        style={{ border: '1px solid var(--line)' }}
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

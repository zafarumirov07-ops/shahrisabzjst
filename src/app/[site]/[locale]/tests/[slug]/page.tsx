import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TestRunner from '@/components/site/TestRunner';
import ViewTracker from '@/components/site/ViewTracker';
import { getCtx } from '@/lib/ctx';
import { getTestBySlug } from '@/lib/data';
import { tr } from '@/lib/i18n/config';

type Params = Promise<{ site: string; locale: string; slug: string }>;

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await params;
  const { site, locale, dict } = await getCtx(Promise.resolve(p));
  const test = await getTestBySlug(site, decodeURIComponent(p.slug));
  if (!test) return { title: dict.tests.title };
  const title = tr(test.subject, locale);
  const description = tr(test.description, locale) || dict.tests.subtitle;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: test.cover_url ? [test.cover_url] : undefined,
    },
  };
}

export default async function TestDetailPage({ params }: { params: Params }) {
  const p = await params;
  const { site, locale, dict, base } = await getCtx(Promise.resolve(p));
  const slug = decodeURIComponent(p.slug);
  const test = await getTestBySlug(site, slug);
  if (!test) notFound();

  const subject = tr(test.subject, locale);
  const src = `/api/tests/${site}/${encodeURIComponent(test.slug)}`;

  return (
    <>
      <TestRunner
        src={src}
        backHref={`${base}/tests`}
        subject={subject}
        teacher={test.teacher}
        questionCount={test.question_count}
        durationMinutes={test.duration_minutes}
        dict={dict}
      />
      <ViewTracker testId={test.id} />
    </>
  );
}

import type { Metadata } from 'next';
import TestsCatalog from '@/components/site/TestsCatalog';
import { PageHeader } from '@/components/site/ui';
import { getCtx, type SiteParams } from '@/lib/ctx';
import { getTests } from '@/lib/data';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: SiteParams }): Promise<Metadata> {
  const { dict } = await getCtx(params);
  return { title: dict.tests.title, description: dict.tests.subtitle };
}

export default async function TestsPage({
  params,
  searchParams,
}: {
  params: SiteParams;
  searchParams: Promise<{ q?: string }>;
}) {
  const { site, locale, dict, base } = await getCtx(params);
  const { q } = await searchParams;
  const tests = await getTests(site);

  return (
    <>
      <PageHeader title={dict.tests.title} subtitle={dict.tests.subtitle} />
      <div className="container-page py-6 sm:py-8">
        <TestsCatalog
          tests={tests}
          locale={locale}
          base={base}
          dict={dict}
          initialQuery={typeof q === 'string' ? q : ''}
        />
      </div>
    </>
  );
}

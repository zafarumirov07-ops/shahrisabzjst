import fs from 'node:fs/promises';
import path from 'node:path';
import { DEMO, DEMO_TEST_HTML, demoTests } from '@/lib/demo';
import { isSite } from '@/lib/site';
import { adminDbConfigured, createAdminClient } from '@/lib/supabase/admin';
import { createPublicClient } from '@/lib/supabase/public';
import { TEST_HTML_PATH_RE, testHtmlResponse } from '@/lib/tests-html';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ site: string; slug: string }> },
) {
  const { site, slug: rawSlug } = await params;
  if (!isSite(site)) return new Response('Not found', { status: 404 });

  const slug = decodeURIComponent(rawSlug);

  if (DEMO) {
    const found = demoTests.find((t) => t.site === site && t.slug === slug);
    if (!found) return new Response('Not found', { status: 404 });
    if (found.html_path.startsWith('supabase/seed/')) {
      const fileHtml = await fs.readFile(path.join(process.cwd(), found.html_path), 'utf8');
      return testHtmlResponse(fileHtml, 'public, max-age=60');
    }
    return testHtmlResponse(DEMO_TEST_HTML, 'public, max-age=60');
  }

  const pub = createPublicClient();
  if (!pub || !adminDbConfigured()) {
    return new Response('Service unavailable', { status: 503 });
  }

  const { data: test, error } = await pub
    .from('tests')
    .select('html_path')
    .eq('site', site)
    .eq('slug', slug)
    .eq('published', true)
    .maybeSingle();

  if (error || !test?.html_path || !TEST_HTML_PATH_RE.test(String(test.html_path))) {
    return new Response('Not found', { status: 404 });
  }

  const admin = createAdminClient();
  const { data: blob, error: dlErr } = await admin.storage.from('tests').download(String(test.html_path));
  if (dlErr || !blob) {
    return new Response('Test file not found', { status: 404 });
  }

  const rawHtml = await blob.text();
  return testHtmlResponse(rawHtml, 'public, s-maxage=60, stale-while-revalidate=300');
}

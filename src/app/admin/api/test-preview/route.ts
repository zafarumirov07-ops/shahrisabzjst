import { isStaffRole } from '@/lib/admin/auth';
import { readSession } from '@/lib/admin/session';
import { adminDbConfigured, createAdminClient } from '@/lib/supabase/admin';
import { TEST_HTML_PATH_RE, testHtmlResponse } from '@/lib/tests-html';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await readSession();
  if (!session || !isStaffRole(session.role)) {
    return new Response('Unauthorized', { status: 401 });
  }
  if (!adminDbConfigured()) {
    return new Response('Service unavailable', { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const path = searchParams.get('path') ?? '';
  if (!TEST_HTML_PATH_RE.test(path)) {
    return new Response('Invalid path', { status: 400 });
  }

  const admin = createAdminClient();
  const { data: blob, error } = await admin.storage.from('tests').download(path);
  if (error || !blob) {
    return new Response('Not found', { status: 404 });
  }

  const rawHtml = await blob.text();
  return testHtmlResponse(rawHtml, 'private, no-store');
}

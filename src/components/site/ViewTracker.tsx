'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_CONFIGURED } from '@/lib/supabase/env';

/**
 * Statistika: post ko'rilishi (postId), test ishlanishi (testId) yoki sayt tashrifi (site).
 * Bir brauzer sessiyasida bir xil narsa faqat bir marta hisoblanadi.
 */
export default function ViewTracker({ postId, testId, site }: { postId?: string; testId?: string; site?: string }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_DEMO === '1' || !SUPABASE_CONFIGURED) return;
    const key = postId ? `viewed:${postId}` : testId ? `tested:${testId}` : `visited:${site}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
    } catch {
      /* sessionStorage yo'q bo'lsa ham hisoblaymiz */
    }
    const db = createClient();
    // Diqqat: supabase-js rpc() "dangasa": so'rov faqat .then()/await bilan yuboriladi (`void` bilan hech qachon ketmaydi)
    const noop = () => {};
    if (postId) {
      db.rpc('track_post_view', { p_post_id: postId }).then(noop, noop);
    } else if (testId) {
      db.rpc('track_test_view', { p_test_id: testId }).then(noop, noop);
    } else if (site) {
      db.rpc('track_page_view', { p_site: site }).then(noop, noop);
    }
  }, [postId, testId, site]);

  return null;
}

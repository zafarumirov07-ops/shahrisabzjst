/**
 * Demo rejim (NEXT_PUBLIC_DEMO=1): Supabase ulanmagan holatda ham saytni eski saytdan
 * ko'chirilgan ma'lumotlar bilan ko'rish uchun. Ishlab chiqarishda ishlatilmaydi.
 */
import seed from '../../supabase/seed/kasbedu.json';
import type { Site } from '@/lib/site';
import type { Album, AlbumItem, EventRow, Page, Post, Program, SiteSettings, Staff, Department, TestItem } from '@/lib/types';

export const DEMO = process.env.NEXT_PUBLIC_DEMO === '1';

type Seed = typeof seed;
const data = seed as Seed;

const i18n = (v: unknown) => (v ?? {}) as Record<string, string>;

export const demoPosts: Post[] = data.posts.map((p, i) => ({
  id: `demo-post-${i}`,
  site: p.site as Site,
  kind: p.kind as 'news' | 'announcement',
  slug: p.slug,
  status: 'published',
  published_at: p.published_at,
  title: i18n(p.title),
  excerpt: i18n(p.excerpt),
  body: i18n(p.body),
  cover_url: p.cover_url ?? null,
  category_id: null,
  pinned: false,
  view_count: 0,
}));

export const demoPages: Page[] = data.pages.map((p, i) => ({
  id: `demo-page-${i}`,
  site: p.site as Site,
  slug: p.slug,
  title: i18n(p.title),
  body: i18n(p.body),
  published: true,
}));

export const demoPrograms: Program[] = data.programs.map((p, i) => {
  const d = p as { description?: unknown; duration?: unknown };
  return {
    id: `demo-program-${i}`,
    slug: p.slug,
    name: i18n(p.name),
    description: i18n(d.description ?? data.programDefaults.description),
    duration: i18n(d.duration ?? data.programDefaults.duration),
    study_form: {},
    language: {},
    quota: null,
    sort_order: p.sort_order,
  };
});

export const demoAlbums: Album[] = data.albums.map((a, i) => ({
  id: `demo-album-${i}`,
  site: a.site as Site,
  slug: a.slug,
  title: i18n(a.title),
  description: i18n(a.description),
  cover_url: a.cover_url ?? null,
  published_at: a.published_at,
}));

export const demoAlbumItems: AlbumItem[] = data.albums.flatMap((a, ai) =>
  a.items.map((it, i) => ({
    id: `demo-item-${ai}-${i}`,
    album_id: `demo-album-${ai}`,
    kind: it.kind as 'image',
    url: it.url,
    caption: null,
    sort_order: i,
  })),
);

export const demoSettings = (site: Site): SiteSettings =>
  ((data.settings as Record<string, unknown>)[site] ?? {}) as SiteSettings;

export const demoStaff: Staff[] = [];
export const demoDepartments: Department[] = [];
export const demoEvents: EventRow[] = [];

export const demoTests: TestItem[] = [
  {
    id: 'demo-test-akusherlik',
    site: 'main',
    slug: 'akusherlik-va-ginekologiya',
    subject: {
      uz: 'Akusherlik va ginekologiya',
      ru: 'Акушерство и гинекология',
      en: 'Obstetrics and Gynecology',
    },
    description: {
      uz: "Mashg'ulot va Imtihon rejimlariga ega interaktiv test simulyatori (53 ta savol bazasi, har seansda 25 ta tasodifiy savol).",
      ru: 'Интерактивный тест-симулятор с режимами тренировки и экзамена (база 53 вопроса, 25 случайных за сеанс).',
      en: 'Interactive test simulator with Practice and Exam modes (53-question bank, 25 random per session).',
    },
    teacher: 'MedTest Pro',
    question_count: 25,
    duration_minutes: 25,
    html_path: 'supabase/seed/demo-test-akusherlik.html',
    cover_url: null,
    sort_order: 0,
    view_count: 18,
  },
  {
    id: 'demo-test-1',
    site: 'main',
    slug: 'anatomiya-va-fiziologiya',
    subject: {
      uz: 'Anatomiya va fiziologiya',
      ru: 'Анатомия и физиология',
      en: 'Anatomy and Physiology',
    },
    description: {
      uz: "1-bosqich talabalari uchun tayyorlov onlayn testi (namuna).",
      ru: 'Подготовительный онлайн-тест для студентов 1 курса (пример).',
      en: 'Preparatory online test for 1st-year students (sample).',
    },
    teacher: "Namuna o'qituvchi",
    question_count: 3,
    duration_minutes: 10,
    html_path: 'demo/anatomiya.html',
    cover_url: null,
    sort_order: 1,
    view_count: 12,
  },
];

export const DEMO_TEST_HTML = `<!DOCTYPE html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Anatomiya va fiziologiya — Onlayn test</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; margin: 0; padding: 24px; background: #f4f8fb; color: #082033; }
    .box { max-width: 720px; margin: 0 auto; background: #fff; border-radius: 18px; padding: 24px; box-shadow: 0 8px 24px rgba(8,32,51,.08); }
    h1 { margin: 0 0 8px; font-size: 22px; }
    p.sub { margin: 0 0 20px; color: #566f82; }
    .q { margin-bottom: 18px; padding: 16px; border-radius: 14px; background: #f1f7fb; }
    .q h3 { margin: 0 0 10px; font-size: 16px; }
    label { display: block; padding: 8px 10px; margin: 4px 0; border-radius: 10px; cursor: pointer; background: #fff; border: 1px solid #d7e5ef; }
    button { background: #16a34a; color: #fff; border: 0; padding: 12px 22px; border-radius: 999px; font-size: 15px; font-weight: 700; cursor: pointer; }
    #res { margin-top: 16px; font-weight: 700; font-size: 18px; color: #0284c7; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Anatomiya va fiziologiya (namuna test)</h1>
    <p class="sub">To'g'ri javoblarni belgilang va "Tekshirish" tugmasini bosing.</p>
    <div class="q">
      <h3>1. Inson yuragi nechta kameradan iborat?</h3>
      <label><input type="radio" name="q1" value="0" /> 2 ta</label>
      <label><input type="radio" name="q1" value="1" /> 4 ta</label>
      <label><input type="radio" name="q1" value="0" /> 3 ta</label>
    </div>
    <div class="q">
      <h3>2. Katta qon aylanish doirasi qayerdan boshlanadi?</h3>
      <label><input type="radio" name="q2" value="1" /> Chap qorinchadan</label>
      <label><input type="radio" name="q2" value="0" /> O'ng qorinchadan</label>
      <label><input type="radio" name="q2" value="0" /> O'ng bo'lmachadan</label>
    </div>
    <div class="q">
      <h3>3. Qon ivishida qaysi qon shaklli elementlari asosiy rol o'ynaydi?</h3>
      <label><input type="radio" name="q3" value="0" /> Eritrotsitlar</label>
      <label><input type="radio" name="q3" value="0" /> Leykotsitlar</label>
      <label><input type="radio" name="q3" value="1" /> Trombotsitlar</label>
    </div>
    <button type="button" onclick="check()">Natijani tekshirish</button>
    <div id="res"></div>
  </div>
  <script>
    function check() {
      var s = 0;
      ['q1','q2','q3'].forEach(function(n){
        var el = document.querySelector('input[name="'+n+'"]:checked');
        if (el && el.value === '1') s++;
      });
      document.getElementById('res').textContent = 'Natija: ' + s + ' / 3 (' + Math.round((s/3)*100) + '%)';
    }
  </script>
</body>
</html>`;

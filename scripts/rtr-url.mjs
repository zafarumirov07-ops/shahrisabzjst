// RTR saytlari manzilini yangilaydi (slug bo'yicha). Ishlatish: node scripts/rtr-url.mjs <slug> <url>
import { getDb } from './_lib.mjs';
const [slug, url] = process.argv.slice(2);
if (!slug || !/^https:\/\//.test(url || '')) throw new Error('Ishlatish: node scripts/rtr-url.mjs <slug> <https-url>');
const db = getDb();
const { data, error } = await db.from('posts').update({ external_url: url }).eq('site', 'main').eq('kind', 'resource').eq('slug', slug).select('slug,external_url');
if (error) throw error;
console.log(data);

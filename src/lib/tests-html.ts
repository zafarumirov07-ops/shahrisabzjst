/**
 * HTML test fayllarini xavfsiz (sandbox) rejimda uzatish yordamchilari.
 *
 * Ikkala himoya qatlami birgalikda ishlaydi:
 *  1) HTTP sarlavhasi: Content-Security-Policy: sandbox ...
 *  2) Ommaviy sahifadagi <iframe sandbox="..."> atributi
 * Natijada test alohida izolyatsiyalangan origin'da ishlaydi va asosiy sayt/admin
 * cookie'lariga yoki DOM'iga hech qachon kira olmaydi.
 */

export const TEST_HTML_PATH_RE = /^\d{4}\/\d{2}\/[a-z0-9-]+\.html?$/;

export const TEST_SANDBOX_FLAGS = 'allow-scripts allow-forms allow-modals allow-popups allow-downloads';

// Sandbox ichida ayrim HTML testlar try/catch siz localStorage/sessionStorage chaqirsa,
// xato berib to'xtab qolmasligi uchun xotirada ishlaydigan kichik zaxira (polyfill).
const STORAGE_SHIM = `<script>(function(){function mem(){var d=Object.create(null);return{get length(){return Object.keys(d).length;},clear:function(){d=Object.create(null);},getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null;},key:function(i){return Object.keys(d)[i]||null;},removeItem:function(k){delete d[k];},setItem:function(k,v){d[String(k)]=String(v);}};}['localStorage','sessionStorage'].forEach(function(n){try{var s=window[n];s.setItem('__t','1');s.removeItem('__t');}catch(_){try{Object.defineProperty(window,n,{value:mem(),configurable:true});}catch(__){}}});})();</script>`;

export function prepareTestHtml(rawHtml: string): string {
  const headMatch = rawHtml.match(/<head(?:\s[^>]*)?>/i);
  if (headMatch && headMatch.index !== undefined) {
    const pos = headMatch.index + headMatch[0].length;
    return `${rawHtml.slice(0, pos)}${STORAGE_SHIM}${rawHtml.slice(pos)}`;
  }
  return `${STORAGE_SHIM}${rawHtml}`;
}

export function testHtmlResponse(rawHtml: string, cacheControl: string): Response {
  const html = prepareTestHtml(rawHtml);
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': `sandbox ${TEST_SANDBOX_FLAGS}`,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': cacheControl,
    },
  });
}

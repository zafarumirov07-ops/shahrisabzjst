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

const VIEWPORT_META = `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`;

// Telefon ekranlarida (<= 640px) har qanday yuklangan HTML test qulay o'qilishi,
// gorizontal toshmasligi va tugmalar (Oldingi/Keyingi/Belgilash) kesilib qolmasligi uchun.
const MOBILE_ADAPT_CSS = `<style data-test-mobile-adapt>
@media (max-width: 640px) {
  html, body {
    max-width: 100% !important;
    overflow-x: hidden !important;
    -webkit-text-size-adjust: 100%;
    touch-action: manipulation;
  }
  body {
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }
  img, video {
    max-width: 100% !important;
    height: auto;
  }
  table {
    display: block;
    max-width: 100% !important;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  p, h1, h2, h3, h4, button, label, li, .question-text, .option-text, .review-q-text {
    overflow-wrap: break-word;
    word-break: break-word;
  }
  .header-container {
    padding: 0.65rem 0.9rem !important;
  }
  .logo {
    font-size: 1.05rem !important;
    gap: 0.5rem !important;
  }
  .container {
    padding: 0.85rem 0.75rem 1.5rem !important;
    max-width: 100% !important;
  }
  .screen-start {
    margin: 0.25rem auto !important;
    gap: 1rem !important;
  }
  .hero-section h1 {
    font-size: 1.5rem !important;
    line-height: 1.2 !important;
  }
  .hero-section p {
    font-size: 0.92rem !important;
  }
  .config-cards {
    grid-template-columns: 1fr !important;
    gap: 0.75rem !important;
  }
  .mode-card, .settings-card, .history-card, .sidebar-card {
    padding: 1rem !important;
    border-radius: 14px !important;
    gap: 0.75rem !important;
  }
  .mode-card h3 {
    font-size: 1.05rem !important;
  }
  .mode-card p {
    font-size: 0.85rem !important;
  }
  .timer-options {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 0.5rem !important;
  }
  .timer-btn {
    padding: 0.65rem 0.5rem !important;
    font-size: 0.85rem !important;
    min-height: 44px;
  }
  .start-btn {
    padding: 0.95rem 1.25rem !important;
    font-size: 1rem !important;
    min-height: 48px;
  }
  .screen-quiz {
    grid-template-columns: 1fr !important;
    gap: 0.9rem !important;
  }
  .quiz-main, .quiz-sidebar {
    gap: 0.85rem !important;
    min-width: 0 !important;
  }
  .quiz-progress-card {
    padding: 0.85rem 1rem !important;
  }
  .question-card {
    padding: 1rem !important;
    gap: 0.95rem !important;
    border-radius: 14px !important;
  }
  .question-header {
    flex-wrap: wrap !important;
    gap: 0.5rem !important;
    padding-bottom: 0.75rem !important;
  }
  .question-text {
    font-size: 1rem !important;
    line-height: 1.5 !important;
  }
  .options-container {
    gap: 0.6rem !important;
  }
  .option-btn {
    padding: 0.85rem 0.95rem !important;
    gap: 0.75rem !important;
    font-size: 0.92rem !important;
    min-height: 48px;
    width: 100% !important;
  }
  .option-btn:hover {
    transform: none !important;
  }
  .quiz-controls {
    display: flex !important;
    flex-wrap: wrap !important;
    gap: 0.5rem !important;
    margin-top: 0.75rem !important;
  }
  .control-btn {
    flex: 1 1 calc(50% - 0.5rem) !important;
    min-width: 0 !important;
    justify-content: center !important;
    padding: 0.75rem 0.65rem !important;
    font-size: 0.88rem !important;
    min-height: 44px;
    white-space: nowrap;
  }
  .control-btn.flag-btn {
    order: 3;
    flex: 1 1 100% !important;
  }
  .timer-widget {
    font-size: 1.35rem !important;
    padding: 0.55rem !important;
  }
  .questions-grid {
    grid-template-columns: repeat(auto-fill, minmax(42px, 1fr)) !important;
    gap: 0.4rem !important;
  }
  .grid-cell {
    min-height: 40px;
    font-size: 0.82rem !important;
  }
  .results-summary-card {
    grid-template-columns: 1fr !important;
    padding: 1.25rem !important;
    gap: 1.25rem !important;
  }
  .metrics-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
    gap: 0.5rem !important;
  }
  .metric-card {
    padding: 0.7rem 0.5rem !important;
  }
  .metric-val {
    font-size: 1.15rem !important;
  }
  .results-actions {
    flex-wrap: wrap !important;
    gap: 0.6rem !important;
  }
  .results-actions > * {
    flex: 1 1 100% !important;
    justify-content: center !important;
  }
  .review-card {
    padding: 1rem !important;
  }
  .modal-overlay {
    padding: 0.9rem !important;
  }
  .modal-card {
    padding: 1.25rem !important;
    gap: 1rem !important;
  }
  .modal-actions {
    flex-wrap: wrap !important;
  }
  .modal-btn {
    flex: 1 1 auto !important;
    text-align: center;
    min-height: 44px;
  }
  .toast-container {
    left: 12px !important;
    right: 12px !important;
    bottom: calc(12px + env(safe-area-inset-bottom, 0px)) !important;
  }
  .toast {
    min-width: 0 !important;
    max-width: none !important;
    width: 100% !important;
    padding: 0.75rem 1rem !important;
    font-size: 0.85rem !important;
  }
  footer {
    padding: 1rem !important;
    font-size: 0.8rem !important;
  }
}
</style>`;

export function prepareTestHtml(rawHtml: string): string {
  const hasViewport = /<meta\s+[^>]*name\s*=\s*["']viewport["']/i.test(rawHtml);
  const headInject = hasViewport ? STORAGE_SHIM : `${VIEWPORT_META}${STORAGE_SHIM}`;

  let html = rawHtml;
  const headOpen = html.match(/<head(?:\s[^>]*)?>/i);
  if (headOpen && headOpen.index !== undefined) {
    const pos = headOpen.index + headOpen[0].length;
    html = `${html.slice(0, pos)}${headInject}${html.slice(pos)}`;
  } else {
    html = `${headInject}${html}`;
  }

  const headClose = html.match(/<\/head>/i);
  if (headClose && headClose.index !== undefined) {
    html = `${html.slice(0, headClose.index)}${MOBILE_ADAPT_CSS}${html.slice(headClose.index)}`;
  } else {
    html = `${html}${MOBILE_ADAPT_CSS}`;
  }

  return html;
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

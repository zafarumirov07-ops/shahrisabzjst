'use client';

type PasteMode = 'any' | 'image' | 'html';

const EXT_FOR_MIME: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'text/html': 'html',
  'application/pdf': 'pdf',
};

function looksLikeHtml(text: string): boolean {
  const s = text.trim();
  return s.length > 20 && /<(?:!doctype\s+html|html\b|head\b|body\b|script\b|style\b|div\b)/i.test(s);
}

function htmlTextToFile(text: string): File {
  const titleMatch = text.match(/<title[^>]*>([^<]{1,80})<\/title>/i);
  const rawName = titleMatch?.[1]?.trim().replace(/[^\p{L}\p{N}\s-]+/gu, '').replace(/\s+/g, '-').toLowerCase();
  const name = `${rawName || 'pasted-test'}.html`;
  return new File([text], name, { type: 'text/html' });
}

/** Klaviatura Ctrl+V (paste event) dan fayl yoki HTML kodini ajratib oladi. */
export function filesFromPasteData(dt: DataTransfer | null | undefined, mode: PasteMode): File[] {
  if (!dt) return [];
  const out: File[] = [];

  for (const file of Array.from(dt.files ?? [])) {
    if (mode === 'image' && !file.type.startsWith('image/')) continue;
    if (mode === 'html' && !/\.html?$/i.test(file.name) && file.type !== 'text/html') continue;
    out.push(file);
  }
  if (out.length > 0) return out;

  for (const item of Array.from(dt.items ?? [])) {
    if (item.kind !== 'file') continue;
    const f = item.getAsFile();
    if (!f) continue;
    if (mode === 'image' && !f.type.startsWith('image/')) continue;
    if (mode === 'html' && !/\.html?$/i.test(f.name) && f.type !== 'text/html') continue;
    out.push(f);
  }
  if (out.length > 0) return out;

  if (mode === 'html') {
    const plain = dt.getData('text/plain');
    if (looksLikeHtml(plain)) return [htmlTextToFile(plain)];
    const html = dt.getData('text/html');
    if (looksLikeHtml(html)) return [htmlTextToFile(html)];
  }

  return [];
}

/** "Ctrl+V" tugmasi bosilganda bufer (clipboard) dan rasm/fayl/HTML o'qiydi. */
export async function readFilesFromClipboard(mode: PasteMode): Promise<{ files: File[]; hint?: string }> {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return { files: [], hint: 'Brauzer buferga kirishni chekladi. Klaviaturada Ctrl+V bosing.' };
  }

  const files: File[] = [];

  if (mode === 'html') {
    // Avval oddiy matn (nusxalangan HTML kodi) ni tekshiramiz — eng ko'p ishlatiladigan holat
    try {
      const text = await navigator.clipboard.readText();
      if (looksLikeHtml(text)) {
        return { files: [htmlTextToFile(text)] };
      }
    } catch {
      /* read() orqali urinib ko'ramiz */
    }
  }

  if (typeof navigator.clipboard.read === 'function') {
    try {
      const items = await navigator.clipboard.read();
      let idx = 0;
      for (const item of items) {
        for (const type of item.types) {
          if (mode === 'image' && !type.startsWith('image/')) continue;
          if (mode === 'html' && type !== 'text/html' && type !== 'text/plain') continue;
          if (mode === 'any' && !type.startsWith('image/') && type !== 'application/pdf') continue;

          const blob = await item.getType(type);
          if (mode === 'html') {
            const txt = await blob.text();
            if (looksLikeHtml(txt)) {
              files.push(htmlTextToFile(txt));
              return { files };
            }
            continue;
          }
          const ext = EXT_FOR_MIME[type] || type.split('/')[1]?.replace(/[^a-z0-9]/gi, '') || 'bin';
          files.push(new File([blob], `clipboard-${Date.now()}-${++idx}.${ext}`, { type }));
        }
      }
      if (files.length > 0) return { files };
    } catch {
      return { files: [], hint: 'Buferga ruxsat berilmadi. Klaviaturada Ctrl+V bosing.' };
    }
  }

  return {
    files: [],
    hint:
      mode === 'html'
        ? 'Buferda HTML kod yoki fayl topilmadi. Fayl nusxalagan bo‘lsangiz klaviaturada Ctrl+V bosing.'
        : 'Buferda mos rasm/fayl topilmadi. Fayl nusxalagan bo‘lsangiz klaviaturada Ctrl+V bosing.',
  };
}

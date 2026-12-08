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

function matchesMode(file: File, mode: PasteMode): boolean {
  if (mode === 'image') {
    return file.type.startsWith('image/') || /\.(?:png|jpe?g|webp|gif|avif)$/i.test(file.name);
  }
  if (mode === 'html') {
    return /\.html?$/i.test(file.name) || file.type === 'text/html' || file.type === 'application/xhtml+xml';
  }
  return true;
}

/** Klaviatura Ctrl+V (paste event) dan fayl (papkadan nusxalangan fayl, skrinshot) yoki HTML kodini ajratib oladi. */
export function filesFromPasteData(
  dt: DataTransfer | null | undefined,
  mode: PasteMode,
  opts: { allowTextHtml?: boolean } = {},
): File[] {
  if (!dt) return [];
  const out: File[] = [];

  for (const file of Array.from(dt.files ?? [])) {
    if (matchesMode(file, mode)) out.push(file);
  }
  if (out.length > 0) return out;

  for (const item of Array.from(dt.items ?? [])) {
    if (item.kind !== 'file') continue;
    const f = item.getAsFile();
    if (f && matchesMode(f, mode)) out.push(f);
  }
  if (out.length > 0) return out;

  if (mode === 'html' && opts.allowTextHtml !== false) {
    const plain = dt.getData('text/plain');
    if (looksLikeHtml(plain)) return [htmlTextToFile(plain)];
    const html = dt.getData('text/html');
    if (looksLikeHtml(html)) return [htmlTextToFile(html)];
  }

  return [];
}

/**
 * "Ctrl+V" tugmasi bosilganda bufer (clipboard) dan rasm/HTML kodini o'qiydi.
 * Eslatma: Chrome/Edge papkadan nusxalangan OS fayllarini JS tugmasiga bermaydi —
 * bunday holatda waitForKey=true qaytadi va foydalanuvchi klaviaturada Ctrl+V bossa darhol yuklanadi.
 */
export async function readFilesFromClipboard(mode: PasteMode): Promise<{
  files: File[];
  waitForKey?: boolean;
  hint?: string;
}> {
  const keyHint =
    mode === 'html'
      ? 'Papkadan nusxalangan .html faylni joylashtirish uchun hoziroq klaviaturada Ctrl+V bosing (brauzer faylni faqat klaviatura orqali o‘qishga ruxsat beradi).'
      : 'Papkadan nusxalangan faylni joylashtirish uchun hoziroq klaviaturada Ctrl+V bosing (brauzer faylni faqat klaviatura orqali o‘qishga ruxsat beradi).';

  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return { files: [], waitForKey: true, hint: keyHint };
  }

  const files: File[] = [];

  if (mode === 'html') {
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
      return { files: [], waitForKey: true, hint: keyHint };
    }
  }

  return { files: [], waitForKey: true, hint: keyHint };
}

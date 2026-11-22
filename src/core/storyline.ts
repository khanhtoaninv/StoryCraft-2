// Bài Storyline (SPEC §16c; mốc 11 đợt 7): tìm tệp khởi chạy trong zip, đoán kiểu tệp. Dùng chung cho app
// (giải nén ở trình duyệt, Q7) và Worker (kiểm lại danh sách tệp trước khi ghi). Không import app.

/** Tên tệp khởi chạy, theo thứ tự ưu tiên (cùng độ sâu thì tên đứng trước thắng). */
export const ENTRY_NAMES = ['story.html', 'index_lms.html', 'index.html'] as const;

export const NO_ENTRY_MSG =
  'Không thấy tệp khởi chạy (story.html, index_lms.html hoặc index.html) trong tệp zip. Hãy xuất lại từ Storyline bằng "Publish › Web" rồi nén cả thư mục.';

/** Chuẩn hóa đường trong zip: dấu `/`, bỏ `./` và `/` đầu. Đường lạ (`..`, rỗng) thì trả null. */
export function cleanPath(p: string): string | null {
  const s = p
    .replace(/\\/g, '/')
    .replace(/^(\.\/)+/, '')
    .replace(/^\/+/, '');
  if (!s || s.endsWith('/')) return null;
  const parts = s.split('/');
  if (parts.some((x) => x === '..' || x === '.' || x === '')) return null;
  // Tệp rác của macOS khi nén.
  if (parts[0] === '__MACOSX' || parts.at(-1) === '.DS_Store') return null;
  return s;
}

/** Tệp khởi chạy: nông nhất trước, cùng độ sâu thì theo `ENTRY_NAMES`. Không thấy thì null. */
export function findEntry(paths: string[]): string | null {
  let best: { p: string; depth: number; rank: number } | null = null;
  for (const raw of paths) {
    const p = cleanPath(raw);
    if (!p) continue;
    const name = p.split('/').at(-1)!.toLowerCase();
    const rank = (ENTRY_NAMES as readonly string[]).indexOf(name);
    if (rank < 0) continue;
    const depth = p.split('/').length;
    if (!best || depth < best.depth || (depth === best.depth && rank < best.rank))
      best = { p, depth, rank };
  }
  return best?.p ?? null;
}

const MIME: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  ico: 'image/x-icon',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  mp4: 'video/mp4',
  webm: 'video/webm',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
  eot: 'application/vnd.ms-fontobject',
  swf: 'application/x-shockwave-flash',
};
export function mimeOf(path: string): string {
  const ext = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase() ?? '';
  return MIME[ext] ?? 'application/octet-stream';
}

export interface StorylineFile {
  path: string;
  hash: string;
  size: number;
  mime: string;
}

/** Giới hạn của một bài Storyline: số tệp, cỡ mỗi tệp, cỡ cả bài. */
export const SL_MAX_FILES = 5000;
export const SL_MAX_FILE = 50 * 1024 * 1024;
export const SL_MAX_TOTAL = 500 * 1024 * 1024;

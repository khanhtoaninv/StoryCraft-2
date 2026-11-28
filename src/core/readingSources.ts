// Tư liệu của Reading (SPEC §11.7): nhận loại link, chặn địa chỉ nội bộ, bỏ mốc giờ của bản chép lời, so chữ sau khi
// "Chia câu, đoạn", và ghi Nguồn. Hàm thuần, dùng chung cho app và máy chủ.
import { normWord } from './audioKit';
import type { Material } from './readingKit';

export const PAGE_MAX_BYTES = 2 * 1024 * 1024;
export const PDF_MAX_BYTES = 20 * 1024 * 1024;

export type LinkKind = 'article' | 'media' | 'youtube';
const MEDIA_FILE = /\.(mp3|m4a|wav|ogg|oga|flac|mp4|m4v|webm|mov|mpeg|mpga)$/i;

/** Loại của một link; không phải http / https thì null. */
export function linkKind(text: string): LinkKind | null {
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
  const host = url.hostname.toLowerCase().replace(/^(www|m)\./, '');
  if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com')
    return 'youtube';
  return MEDIA_FILE.test(url.pathname) ? 'media' : 'article';
}

/** Các link người dùng nhập: mỗi dòng một link. */
export const linkLines = (text: string) => [
  ...new Set(
    text
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];

// ---------- Địa chỉ nội bộ ----------

function privateV4(ip: string): boolean {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = p;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168)) ||
    (a === 198 && (b === 18 || b === 19 || b === 51)) ||
    (a === 203 && b === 0) ||
    a >= 224
  );
}

/** Địa chỉ IP không thuộc mạng công cộng. Chữ không phải IP thì false. */
export function privateIp(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return privateV4(h);
  if (!h.includes(':')) return false;
  // IPv6: chỉ nhận địa chỉ toàn cục (2000::/3), trừ dải tài liệu và dải bọc IPv4.
  return !/^[23][0-9a-f]{3}:/.test(h) || /^2001:0?db8:/.test(h) || /^2002:/.test(h);
}

/** Lý do không được tải địa chỉ này; được thì null. */
export function urlProblem(url: URL): string | null {
  if (url.protocol !== 'http:' && url.protocol !== 'https:')
    return 'Chỉ nhận link http hoặc https.';
  if (url.username || url.password) return 'Link không được kèm tên đăng nhập.';
  if (url.port) return 'Link không được dùng cổng riêng.';
  const host = url.hostname.toLowerCase().replace(/\.$/, '');
  if (privateIp(host)) return 'Không tải được địa chỉ nội bộ.';
  if (!host.includes('.') && !host.includes(':')) return 'Không tải được địa chỉ nội bộ.';
  if (/(^|\.)(localhost|local|internal|intranet|lan|home|arpa|test)$/.test(host))
    return 'Không tải được địa chỉ nội bộ.';
  return null;
}

// ---------- Bản chép lời ----------

const CLOCK = String.raw`(?:\d{1,2}:)?\d{1,2}:\d{2}(?:[.,]\d{1,3})?`;
const CUE = new RegExp(`^\\s*${CLOCK}\\s*-->.*$`);
const LEAD = new RegExp(`^\\s*[\\[(]?${CLOCK}[\\])]?\\s*[-–|]?\\s*`);
const BRACKET = new RegExp(`[\\[(]${CLOCK}[\\])]`, 'g');
/** "1 minute, 5 seconds": nhãn đọc màn hình đi kèm khi chép từ trang video. */
const SPOKEN = /^\s*(\d+\s+(hours?|minutes?|seconds?),?\s*)+$/i;

/** Bỏ mốc giờ, số thứ tự phụ đề và đầu tệp phụ đề; nối thành một đoạn mỗi khối. */
export function stripTimes(text: string): string {
  const lines = text.split(/\r?\n/);
  const srt = lines.some((l) => CUE.test(l));
  return lines
    .filter(
      (l) =>
        !CUE.test(l) &&
        !SPOKEN.test(l) &&
        !(srt && /^\s*\d+\s*$/.test(l)) &&
        !/^\s*(WEBVTT|Kind:|Language:|NOTE\b)/.test(l),
    )
    .map((l) =>
      l
        .replace(LEAD, '')
        .replace(BRACKET, ' ')
        .replace(/<[^>]*>/g, ''),
    )
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

const wordsOf = (text: string) =>
  text
    .split(/[\s—–]+/)
    .map(normWord)
    .filter(Boolean);

/** Hai bản chữ có cùng các từ theo cùng thứ tự (bỏ qua dấu câu, chữ hoa, cách xuống dòng). */
export function sameWords(a: string, b: string): boolean {
  const x = wordsOf(a);
  const y = wordsOf(b);
  return x.length === y.length && x.every((w, i) => w === y[i]);
}

// ---------- Nguồn ----------

/** Nguồn tự điền từ các nguồn đã dùng; `adapted`: bài đã qua "Soạn bài đọc". */
export function autoSource(list: Material[], adapted: boolean): string {
  const cites = [...new Set(list.map((m) => m.cite?.trim() ?? '').filter(Boolean))];
  if (!cites.length) return '';
  return (adapted ? 'Adapted from ' : '') + cites.join('; ');
}

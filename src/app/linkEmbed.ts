// Đổi đường dẫn YouTube thành đường nhúng để mục Link mở ngay trong khung của app (0.12.168).
// YouTube chặn nhúng đường dẫn xem thường (`watch?v=`), chỉ nhúng được dạng `/embed/<mã>`.

const ID = /^[\w-]{6,20}$/;

/** "90", "1m30s", "1h2m3s" → số giây; không đọc được thì 0. */
function seconds(t: string | null): number {
  if (!t) return 0;
  if (/^\d+$/.test(t)) return Number(t);
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

/** Đường nhúng của một link YouTube; không phải YouTube (hoặc không đọc được mã video) thì `null`. */
export function youtubeEmbed(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  let id: string | null = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1] ?? null;
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, kind, rest] = u.pathname.split('/');
    if (kind === 'watch') id = u.searchParams.get('v');
    else if (kind === 'embed' || kind === 'shorts' || kind === 'live') id = rest ?? null;
  }
  if (!id || !ID.test(id)) return null;
  const q = new URLSearchParams({ rel: '0' });
  const start = seconds(u.searchParams.get('t') ?? u.searchParams.get('start'));
  if (start > 0) q.set('start', String(start));
  return `https://www.youtube-nocookie.com/embed/${id}?${q.toString()}`;
}

// Máy chủ tải một địa chỉ do giáo viên đưa (link báo, link tệp âm / video của Reading, SPEC §11.7): chỉ http, https,
// không địa chỉ nội bộ kể cả sau chuyển hướng và kể cả tên miền trỏ vào mạng nội bộ, giới hạn dung lượng và thời
// gian chờ. Không gửi cookie hay thông tin người dùng.
import { privateIp, urlProblem } from '../../../src/core/readingSources';
import type { Ctx } from './api';
import { fail } from './http';

const DNS_URL = 'https://cloudflare-dns.com/dns-query';
const HOPS = 5;

const refused = (why: string) => fail(422, 'link', why);

/** Địa chỉ được phép riêng cho kiểm thử (`FETCH_ALLOW`: "host:cổng", cách nhau dấu phẩy). */
const allowed = (c: Ctx, url: URL) =>
  !!c.env.FETCH_ALLOW && c.env.FETCH_ALLOW.split(',').includes(url.host);

/** Tên miền phải trỏ tới địa chỉ công cộng. */
async function checkDns(c: Ctx, host: string, signal: AbortSignal) {
  if (/^[\d.]+$/.test(host) || host.includes(':')) return;
  const ips: string[] = [];
  for (const type of ['A', 'AAAA']) {
    const res = await fetch(
      `${c.env.DNS_URL || DNS_URL}?name=${encodeURIComponent(host)}&type=${type}`,
      { headers: { accept: 'application/dns-json' }, signal },
    );
    if (!res.ok) throw refused('Chưa kiểm tra được địa chỉ này. Thử lại hoặc dán tay.');
    const body = (await res.json()) as { Answer?: { type: number; data: string }[] };
    for (const a of body.Answer ?? []) if (a.type === 1 || a.type === 28) ips.push(a.data);
  }
  if (!ips.length) throw refused('Không tìm thấy trang này.');
  if (ips.some(privateIp)) throw refused('Không tải được địa chỉ nội bộ.');
}

async function readLimited(res: Response, max: number, tooBig: string): Promise<Uint8Array> {
  if (Number(res.headers.get('content-length') ?? 0) > max) {
    await res.body?.cancel();
    throw refused(tooBig);
  }
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = res.body?.getReader();
  for (let got = await reader?.read(); got && !got.done; got = await reader!.read()) {
    size += got.value.byteLength;
    if (size > max) {
      await reader!.cancel();
      throw refused(tooBig);
    }
    parts.push(got.value);
  }
  const out = new Uint8Array(size);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.byteLength;
  }
  return out;
}

export async function fetchPublic(
  c: Ctx,
  address: string,
  opts: { max: number; wait: number; tooBig: string; accept: (mime: string) => string | null },
): Promise<{ bytes: Uint8Array; mime: string; type: string; url: string }> {
  const signal = AbortSignal.timeout(opts.wait);
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw refused('Link không hợp lệ.');
  }
  try {
    for (let hop = 0; hop <= HOPS; hop++) {
      if (!allowed(c, url)) {
        const why = urlProblem(url);
        if (why) throw refused(why);
        await checkDns(c, url.hostname.replace(/\.$/, ''), signal);
      }
      const res = await fetch(url.href, {
        redirect: 'manual',
        signal,
        headers: { 'user-agent': 'StoryCraft', accept: '*/*' },
      });
      const next = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && next) {
        await res.body?.cancel();
        url = new URL(next, url);
        continue;
      }
      if (!res.ok) {
        await res.body?.cancel();
        throw refused(`Trang trả lỗi ${res.status}. Hãy dán tay.`);
      }
      const type = res.headers.get('content-type') ?? '';
      const mime = type.split(';')[0].trim().toLowerCase();
      const why = opts.accept(mime);
      if (why) {
        await res.body?.cancel();
        throw refused(why);
      }
      return { bytes: await readLimited(res, opts.max, opts.tooBig), mime, type, url: url.href };
    }
    throw refused('Link chuyển hướng quá nhiều lần.');
  } catch (e) {
    if ((e as { status?: number }).status) throw e;
    throw refused(
      signal.aborted
        ? 'Chờ quá lâu, trang không trả lời. Hãy dán tay.'
        : 'Không tải được địa chỉ này. Hãy dán tay.',
    );
  }
}

/** Chữ của trang theo bảng mã trang khai (không đọc được thì UTF-8). */
export function decodePage(bytes: Uint8Array, type: string): string {
  const head = new TextDecoder().decode(bytes.subarray(0, 4096));
  const name =
    /charset=["']?([\w-]+)/i.exec(type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
  try {
    return new TextDecoder(name ?? 'utf-8').decode(bytes);
  } catch {
    return new TextDecoder().decode(bytes);
  }
}

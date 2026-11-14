// Tự sinh script cho tệp âm bằng dịch vụ chuyển giọng nói thành chữ của OpenAI (SPEC §12.4).
// Khóa API là cài đặt của app trên máy người dùng (localStorage `sc.stt`), KHÔNG nằm trong course.
import type { AudioScript } from './types';

export interface SttConfig {
  /** Địa chỉ gốc của dịch vụ (mặc định OpenAI); cho đổi sang dịch vụ tương thích. */
  url: string;
  key: string;
  /** Người dùng đã đồng ý gửi âm thanh ra ngoài thiết bị (hỏi lần đầu). */
  consent?: boolean;
  /** Người dùng đã đồng ý gửi chữ ra ngoài để tạo âm (Gen Âm, hỏi lần đầu). */
  ttsConsent?: boolean;
}

export const STT_DEFAULT_URL = 'https://api.openai.com';
export const STT_MODEL = 'whisper-1';
/** Giới hạn tệp của dịch vụ OpenAI. */
export const STT_MAX_BYTES = 25 * 1024 * 1024;

const STORE_KEY = 'sc.stt';

export function readStt(): SttConfig | null {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<SttConfig>;
    if (!v || typeof v.key !== 'string' || !v.key) return null;
    return {
      url: typeof v.url === 'string' && v.url ? v.url : STT_DEFAULT_URL,
      key: v.key,
      consent: !!v.consent,
      ...(v.ttsConsent ? { ttsConsent: true } : {}),
    };
  } catch {
    return null;
  }
}

export function writeStt(cfg: SttConfig | null): void {
  try {
    if (cfg) localStorage.setItem(STORE_KEY, JSON.stringify(cfg));
    else localStorage.removeItem(STORE_KEY);
  } catch {
    /* bỏ qua */
  }
}

/** Hiện khóa đã lưu dưới dạng che (không hiện lại khóa thật). */
export function maskKey(key: string): string {
  if (key.length <= 8) return '••••';
  return `${key.slice(0, 3)}…${key.slice(-4)}`;
}

/** Địa chỉ đầy đủ của lệnh chuyển giọng nói thành chữ. */
export function transcriptionUrl(base: string): string {
  return `${base.trim().replace(/\/+$/, '')}/v1/audio/transcriptions`;
}

/** Đổi chuỗi data URL (tệp âm trong thư viện) thành Blob để gửi đi. */
export function dataUrlToBlob(dataUrl: string): Blob | null {
  const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(dataUrl);
  if (!m) return null;
  const type = m[1] || 'application/octet-stream';
  if (!m[2]) return new Blob([decodeURIComponent(m[3])], { type });
  const bin = atob(m[3]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

/** Chữ của dịch vụ là chữ thường; định dạng chữ như Text (src/lecture/rich.ts) lưu chữ thường nguyên văn. */
const toRich = (s: string) => s;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/**
 * Đổi kết quả `verbose_json` của OpenAI thành script: mỗi đoạn (segment) là một dòng, kèm thời gian
 * từng từ nếu có. Không có đoạn thì cả chữ là một dòng.
 */
export function parseTranscription(json: unknown, duration?: number): AudioScript {
  const r = (json && typeof json === 'object' ? json : {}) as {
    text?: unknown;
    duration?: unknown;
    segments?: unknown;
    words?: unknown;
  };
  const segs = Array.isArray(r.segments) ? (r.segments as Record<string, unknown>[]) : [];
  const lines = segs
    .map((s) => ({
      t0: num(s.start),
      t1: num(s.end),
      html: toRich(String(s.text ?? '').trim()),
    }))
    .filter((l) => l.html);
  if (!lines.length) {
    const text = String(r.text ?? '').trim();
    if (text) lines.push({ t0: 0, t1: num(r.duration) || duration || 0, html: toRich(text) });
  }
  const words = Array.isArray(r.words)
    ? (r.words as Record<string, unknown>[])
        .map((w) => ({ w: String(w.word ?? '').trim(), t0: num(w.start), t1: num(w.end) }))
        .filter((w) => w.w)
    : [];
  return words.length ? { lines, words } : { lines };
}

export class SttError extends Error {
  constructor(
    message: string,
    readonly code: 'nokey' | 'toolarge' | 'nofile' | 'auth' | 'network' | 'server' | 'aborted',
  ) {
    super(message);
  }
}

/** Gửi tệp âm tới dịch vụ và trả về script. Lỗi thì ném `SttError` có thông báo tiếng Việt. */
export async function transcribe(
  audio: Blob,
  fileName: string,
  cfg: SttConfig,
  signal?: AbortSignal,
): Promise<AudioScript> {
  if (!cfg.key) throw new SttError('Chưa nhập khóa API của OpenAI.', 'nokey');
  if (audio.size > STT_MAX_BYTES)
    throw new SttError(
      'Tệp âm lớn hơn 25 MB: dịch vụ không nhận. Hãy cắt ngắn tệp rồi thử lại.',
      'toolarge',
    );
  const form = new FormData();
  form.append('file', audio, fileName || 'audio');
  form.append('model', STT_MODEL);
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'segment');
  form.append('timestamp_granularities[]', 'word');
  let res: Response;
  try {
    res = await fetch(transcriptionUrl(cfg.url), {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.key}` },
      body: form,
      signal,
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw new SttError('Đã hủy tạo script.', 'aborted');
    throw new SttError(
      'Không gọi được dịch vụ (mất mạng, hoặc trình duyệt chặn gọi tới địa chỉ này).',
      'network',
    );
  }
  if (res.status === 401 || res.status === 403)
    throw new SttError('Khóa API không đúng hoặc không có quyền.', 'auth');
  if (!res.ok) {
    let detail = '';
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      detail = body?.error?.message ?? '';
    } catch {
      /* bỏ qua */
    }
    throw new SttError(`Dịch vụ báo lỗi ${res.status}${detail ? `: ${detail}` : ''}.`, 'server');
  }
  return parseTranscription(await res.json());
}

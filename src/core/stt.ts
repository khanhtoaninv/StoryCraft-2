// Tạo script từ âm và tạo âm từ chữ bằng OpenAI (SPEC §12.4). Mọi lời gọi đi qua máy chủ bằng khóa Admin
// nhập; trình duyệt không giữ khóa. Tệp này dùng chung cho app và máy chủ (không đụng DOM ở mức tệp).
import type { AudioScript } from './types';

export const STT_MODEL = 'whisper-1';
/** Giới hạn tệp của dịch vụ OpenAI. */
export const STT_MAX_BYTES = 25 * 1024 * 1024;

export const TTS_MODEL = 'tts-1';
export const TTS_FORMAT = 'mp3';
/** Giới hạn chữ của dịch vụ. */
export const TTS_MAX_CHARS = 4096;
/** Các giọng của mô hình tts-1. */
export const TTS_VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'] as const;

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
    readonly code: 'nokey' | 'toolarge' | 'nofile' | 'network' | 'server' | 'aborted',
  ) {
    super(message);
  }
}

/** Gọi một đường dịch vụ của máy chủ. Lỗi thì ném `SttError` có thông báo tiếng Việt. */
export async function aiFetch(path: string, init: RequestInit, aborted: string): Promise<Response> {
  let res: Response;
  try {
    // Cookie phiên do trình duyệt tự gửi (cùng gốc).
    res = await fetch(`/api/v1/ai/${path}`, { method: 'POST', ...init });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw new SttError(aborted, 'aborted');
    throw new SttError('Chưa nối được máy chủ. Kiểm tra mạng rồi thử lại.', 'network');
  }
  if (res.ok) return res;
  const body = (await res.json().catch(() => null)) as {
    error?: string;
    message?: string;
  } | null;
  throw new SttError(
    body?.message ?? `Máy chủ báo lỗi ${res.status}.`,
    body?.error === 'nokey' ? 'nokey' : 'server',
  );
}

/** Gửi tệp âm qua máy chủ và nhận script. */
export async function transcribe(
  audio: Blob,
  fileName: string,
  signal?: AbortSignal,
): Promise<AudioScript> {
  if (audio.size > STT_MAX_BYTES)
    throw new SttError(
      'Tệp âm lớn hơn 25 MB: dịch vụ không nhận. Hãy cắt ngắn tệp rồi thử lại.',
      'toolarge',
    );
  const res = await aiFetch(
    `transcribe?name=${encodeURIComponent(fileName || 'audio')}`,
    {
      headers: { 'content-type': audio.type || 'application/octet-stream' },
      body: audio,
      signal,
    },
    'Đã hủy tạo script.',
  );
  return ((await res.json()) as { script: AudioScript }).script;
}

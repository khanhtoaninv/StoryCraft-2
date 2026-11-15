// Tạo âm từ chữ (Gen Âm, SPEC §12.4 bản 1.4, kiểm tay lần 4 F14) bằng dịch vụ chuyển chữ thành giọng
// nói của OpenAI. Dùng chung khóa và địa chỉ với tạo script (`sc.stt`, src/core/stt.ts).
import { SttError, type SttConfig } from './stt';

export const TTS_MODEL = 'tts-1';
export const TTS_FORMAT = 'mp3';
/** Giới hạn chữ của dịch vụ. */
export const TTS_MAX_CHARS = 4096;
/** Các giọng của mô hình tts-1. */
export const TTS_VOICES = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'] as const;
export type TtsVoice = (typeof TTS_VOICES)[number];
export const TTS_DEFAULT_VOICE: TtsVoice = 'alloy';

/** Địa chỉ đầy đủ của lệnh chuyển chữ thành giọng nói. */
export function speechUrl(base: string): string {
  return `${base.trim().replace(/\/+$/, '')}/v1/audio/speech`;
}

/** Tên tệp âm tạo ra: vài chữ đầu của nội dung, đuôi mp3. */
export function speechFileName(text: string): string {
  const head = text
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join(' ')
    .replace(/[\\/:*?"<>|]/g, '')
    .slice(0, 40)
    .trim();
  return `${head || 'giong-may'}.${TTS_FORMAT}`;
}

/**
 * Gửi chữ tới dịch vụ và nhận tệp âm (mp3). Chữ trống hoặc dài hơn 4096 ký tự thì báo lỗi, không gửi.
 * Lỗi thì ném `SttError` có thông báo tiếng Việt.
 */
export async function synthesize(
  text: string,
  voice: string,
  cfg: SttConfig,
  signal?: AbortSignal,
): Promise<Blob> {
  const input = text.trim();
  if (!cfg.key) throw new SttError('Chưa nhập khóa API của OpenAI.', 'nokey');
  if (!input) throw new SttError('Chưa có chữ để tạo âm.', 'nofile');
  if (input.length > TTS_MAX_CHARS)
    throw new SttError(
      `Chữ dài ${input.length} ký tự, dịch vụ chỉ nhận tối đa ${TTS_MAX_CHARS}. Hãy chia nhỏ rồi thử lại.`,
      'toolarge',
    );
  let res: Response;
  try {
    res = await fetch(speechUrl(cfg.url), {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: TTS_MODEL, input, voice, response_format: TTS_FORMAT }),
      signal,
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw new SttError('Đã hủy tạo âm.', 'aborted');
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
  const blob = await res.blob();
  return blob.type.startsWith('audio/') ? blob : new Blob([blob], { type: 'audio/mpeg' });
}

/** Đọc Blob thành data URL (lưu vào thư viện của course như tệp tải lên). */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

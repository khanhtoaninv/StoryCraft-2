// Tạo âm từ chữ (Gen Âm, SPEC §12.4) bằng dịch vụ chuyển chữ thành giọng nói, gọi qua máy chủ.
import { aiFetch, SttError, TTS_FORMAT, TTS_MAX_CHARS, TTS_VOICES } from './stt';

export { TTS_FORMAT, TTS_MAX_CHARS, TTS_VOICES };
export type TtsVoice = (typeof TTS_VOICES)[number];
export const TTS_DEFAULT_VOICE: TtsVoice = 'alloy';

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
 * Gửi chữ qua máy chủ và nhận tệp âm (mp3). Chữ trống hoặc dài hơn 4096 ký tự thì báo lỗi, không gửi.
 * Lỗi thì ném `SttError` có thông báo tiếng Việt.
 */
export async function synthesize(text: string, voice: string, signal?: AbortSignal): Promise<Blob> {
  const input = text.trim();
  if (!input) throw new SttError('Chưa có chữ để tạo âm.', 'nofile');
  if (input.length > TTS_MAX_CHARS)
    throw new SttError(
      `Chữ dài ${input.length} ký tự, dịch vụ chỉ nhận tối đa ${TTS_MAX_CHARS}. Hãy chia nhỏ rồi thử lại.`,
      'toolarge',
    );
  const res = await aiFetch(
    'speech',
    {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: input, voice }),
      signal,
    },
    'Đã hủy tạo âm.',
  );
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

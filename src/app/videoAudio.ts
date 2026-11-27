// Tách tiếng từ video ngay trong trình duyệt để tạo script (SPEC §12.4; kế hoạch Video mục 2.3). Chỉ chạy khi
// người dùng bấm; phần tiếng chỉ nằm trong bộ nhớ, gửi đi từng đoạn, không lưu thành mục.
import type { AudioScript } from '../core/types';
import { chunkAudio, joinScripts } from '../core/videoKit';

const RATE = 16_000;
export const NO_SOUND_MSG = 'Không đọc được tiếng của video này. Hãy dán hoặc gõ script.';

/** Tiếng của tệp video: 16 kHz, một kênh, biên độ trong [-1, 1]. */
export async function soundOf(bytes: ArrayBuffer): Promise<Float32Array> {
  let buf: AudioBuffer;
  try {
    buf = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(bytes);
  } catch {
    throw new Error(NO_SOUND_MSG);
  }
  const channels = Array.from({ length: buf.numberOfChannels }, (_, i) => buf.getChannelData(i));
  const out = new Float32Array(buf.length);
  let heard = false;
  for (let i = 0; i < out.length; i++) {
    let sum = 0;
    for (const c of channels) sum += c[i];
    const v = Math.max(-1, Math.min(1, sum / channels.length));
    out[i] = v;
    if (v) heard = true;
  }
  if (!heard) throw new Error(NO_SOUND_MSG);
  return out;
}

/** Tệp WAV 16 bit, một kênh. */
export function wavBlob(samples: Float32Array, rate = RATE): Blob {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, s: string) =>
    [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++)
    view.setInt16(44 + i * 2, Math.round(samples[i] * 0x7fff), true);
  return new Blob([view.buffer], { type: 'audio/wav' });
}

/**
 * Script của một video: tách tiếng, cắt đoạn, chép lời lần lượt, ghép lại. Một đoạn lỗi thì ném lỗi (script
 * đang có không đổi).
 */
export async function videoScript(
  video: Blob,
  transcribe: (chunk: Blob) => Promise<AudioScript>,
  signal: AbortSignal,
  onStep: (done: number, count: number) => void,
): Promise<AudioScript> {
  const samples = await soundOf(await video.arrayBuffer());
  const parts: { at: number; script: AudioScript }[] = [];
  const chunks = chunkAudio(samples, RATE);
  for (const [i, [from, to]] of chunks.entries()) {
    signal.throwIfAborted();
    onStep(i, chunks.length);
    const script = await transcribe(wavBlob(samples.subarray(from, to)));
    parts.push({ at: from / RATE, script });
  }
  const out = joinScripts(parts);
  if (!out.lines.length) throw new Error('Dịch vụ không nghe được lời nào trong video này.');
  return out;
}

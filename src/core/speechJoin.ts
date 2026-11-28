// Âm của bài Reading dài (SPEC §11.7): cắt chữ thành các phần dịch vụ giọng đọc nhận được, ghép các tệp mp3 trả về
// thành một tệp. Hàm thuần.
import { blockText, sentencesOf, stripReading, type Block } from './readingKit';
import { TTS_MAX_CHARS } from './stt';

/** Cắt một đoạn quá dài ở khoảng trắng. */
function hardCut(text: string, max: number): string[] {
  const out: string[] = [];
  let rest = text;
  while (rest.length > max) {
    const at = rest.lastIndexOf(' ', max);
    const cut = at > 0 ? at : max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/**
 * Các phần chữ gửi đi, theo thứ tự đọc: cắt ở cuối đoạn; đoạn quá dài thì cuối câu. Tiêu đề được đọc; dấu `[ ]`,
 * `[[ ]]` không gửi.
 */
export function speechParts(blocks: Block[], max = TTS_MAX_CHARS): string[] {
  const pieces: { text: string; glue: string }[] = [];
  const all = sentencesOf(blocks);
  blocks.forEach((b, i) => {
    const text = stripReading(blockText(b)).trim();
    if (!text) return;
    if (text.length <= max) {
      pieces.push({ text, glue: '\n\n' });
      return;
    }
    all
      .filter((s) => s.block === i)
      .flatMap((s) => hardCut(s.text.trim(), max))
      .forEach((t, k) => pieces.push({ text: t, glue: k ? ' ' : '\n\n' }));
  });
  const out: string[] = [];
  for (const p of pieces) {
    const last = out.at(-1);
    if (last !== undefined && last.length + p.glue.length + p.text.length <= max)
      out[out.length - 1] = last + p.glue + p.text;
    else out.push(p.text);
  }
  return out;
}

/** kbit/s của Layer III: MPEG 1 và MPEG 2 / 2.5. */
const RATES_1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const RATES_2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
const SAMPLE = [44100, 48000, 32000];

/** Độ dài khung đầu tiên nếu đó là khung thông tin (Xing / Info: ghi thời lượng của riêng phần đó). */
function infoFrame(b: Uint8Array): number {
  if (b.length < 40 || b[0] !== 0xff || (b[1] & 0xe0) !== 0xe0) return 0;
  const version = (b[1] >> 3) & 3;
  const layer = (b[1] >> 1) & 3;
  const rate = SAMPLE[(b[2] >> 2) & 3];
  const kbps = (version === 3 ? RATES_1 : RATES_2)[b[2] >> 4];
  if (layer !== 1 || version === 1 || !rate || !kbps) return 0;
  const hz = version === 3 ? rate : version === 2 ? rate / 2 : rate / 4;
  const size = Math.floor(((version === 3 ? 144 : 72) * kbps * 1000) / hz) + ((b[2] >> 1) & 1);
  const head = String.fromCharCode(...b.subarray(0, Math.min(size, 64)));
  return head.includes('Xing') || head.includes('Info') ? size : 0;
}

/** Phần âm thanh của một tệp mp3: bỏ thẻ ID3 đầu, cuối và khung thông tin. */
export function mp3Frames(file: Uint8Array): Uint8Array {
  let from = 0;
  let to = file.length;
  if (to > 10 && file[0] === 0x49 && file[1] === 0x44 && file[2] === 0x33) {
    const size = (file[6] << 21) | (file[7] << 14) | (file[8] << 7) | file[9];
    from = Math.min(to, 10 + size + (file[5] & 0x10 ? 10 : 0));
  }
  if (to - from >= 128 && file[to - 128] === 0x54 && file[to - 127] === 0x41) {
    if (file[to - 126] === 0x47) to -= 128;
  }
  const body = file.subarray(from, to);
  return body.subarray(infoFrame(body));
}

/** Ghép các phần mp3 (cùng giọng, cùng định dạng) thành một tệp; một phần thì giữ nguyên. */
export function joinMp3(files: Uint8Array[]): Uint8Array {
  if (files.length === 1) return files[0];
  const parts = files.map(mp3Frames);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

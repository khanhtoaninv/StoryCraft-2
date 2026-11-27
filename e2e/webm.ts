// Video thử cho ca kiểm: trình duyệt tự ghi một đoạn WebM (hình đổi màu, có tiếng), không commit tệp lớn. Tệp do
// MediaRecorder ghi không có thời lượng ở phần đầu nên chèn thêm để tua được như video thường.
import type { Page } from '@playwright/test';

/** Chèn phần tử Duration (ms) vào khối Info của WebM. */
function withDuration(b: Buffer, ms: number): Buffer {
  const at = b.indexOf(Buffer.from([0x15, 0x49, 0xa9, 0x66]));
  if (at < 0) throw new Error('WebM thiếu khối Info');
  const first = b[at + 4];
  let len = 1;
  while (len <= 8 && !(first & (0x80 >> (len - 1)))) len++;
  let size = first & (0xff >> len);
  for (let i = 1; i < len; i++) size = size * 256 + b[at + 4 + i];
  const body = b.subarray(at + 4 + len, at + 4 + len + size);
  const dur = Buffer.alloc(11);
  dur.writeUInt16BE(0x4489, 0);
  dur[2] = 0x88;
  dur.writeDoubleBE(ms, 3);
  const head = Buffer.alloc(8);
  head.writeBigUInt64BE(BigInt(size + dur.length));
  head[0] = 0x01;
  return Buffer.concat([
    b.subarray(0, at + 4),
    head,
    body,
    dur,
    b.subarray(at + 4 + len + size),
  ]);
}

const cache = new Map<number, Promise<Buffer>>();

/** Một video WebM 320 × 180 dài `sec` giây (ghi theo thời gian thật; dùng lại trong cùng tiến trình). */
export function webm(page: Page, sec: number): Promise<Buffer> {
  let made = cache.get(sec);
  if (!made) {
    made = record(page, sec);
    cache.set(sec, made);
  }
  return made;
}

async function record(page: Page, sec: number) {
  // Ghi ở một trang riêng để không đụng trang đang kiểm.
  const p = await page.context().newPage();
  await p.goto('/');
  const b64 = await p.evaluate(async (seconds) => {
    const cv = Object.assign(document.createElement('canvas'), { width: 320, height: 180 });
    const g = cv.getContext('2d')!;
    const ac = new AudioContext();
    await ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    gain.gain.value = 0.05;
    const dst = ac.createMediaStreamDestination();
    osc.connect(gain).connect(dst);
    osc.start();
    const stream = new MediaStream([
      ...cv.captureStream(15).getTracks(),
      ...dst.stream.getTracks(),
    ]);
    const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    const done = new Promise((ok) => (rec.onstop = ok));
    let n = 0;
    const timer = setInterval(() => {
      g.fillStyle = `hsl(${(n++ * 7) % 360} 60% 45%)`;
      g.fillRect(0, 0, 320, 180);
    }, 66);
    rec.start(500);
    await new Promise((ok) => setTimeout(ok, seconds * 1000));
    rec.stop();
    await done;
    clearInterval(timer);
    await ac.close();
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000)
      s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }, sec);
  await p.close();
  return withDuration(Buffer.from(b64, 'base64'), sec * 1000);
}

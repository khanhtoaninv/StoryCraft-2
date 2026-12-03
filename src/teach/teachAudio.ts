// Âm thanh và hiệu ứng của màn dạy (mốc 13a): làm bằng WebAudio, không cần tệp âm (kho âm do Admin quản lý để sau).
// Gồm: tiếng tíc tắc hẹn giờ, vỗ tay + pháo giấy khi vòng quay dừng, tiếng tích khi kim chạm que, nhạc sinh nhật.

let AC: AudioContext | null = null;
const ctx = () => (AC ??= new AudioContext());
const CONFETTI = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#f472b6'];

/** Một tiếng "tíc" của đồng hồ. */
export function tickSnd() {
  try {
    const a = ctx();
    const o = a.createOscillator();
    const g = a.createGain();
    o.frequency.value = 1100;
    g.gain.value = 0.08;
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.04);
  } catch {
    /* không có âm thanh thì thôi */
  }
}

/** Tiếng tích khi kim chạm một que cắm của vòng quay. */
export function pegSnd() {
  try {
    const a = ctx();
    const o = a.createOscillator();
    const g = a.createGain();
    const T = a.currentTime;
    o.type = 'triangle';
    o.frequency.setValueAtTime(1900, T);
    o.frequency.exponentialRampToValueAtTime(900, T + 0.03);
    g.gain.setValueAtTime(0.12, T);
    g.gain.exponentialRampToValueAtTime(0.001, T + 0.05);
    o.connect(g);
    g.connect(a.destination);
    o.start();
    o.stop(T + 0.06);
  } catch {
    /* bỏ qua */
  }
}

/** Pháo giấy rơi phủ cả màn (tự gỡ sau vài giây). `n` số mảnh, `long` rơi chậm hơn. */
export function confetti(n = 90, root: HTMLElement = document.body, long = false): HTMLElement {
  const d = document.createElement('div');
  d.className = long ? 'tw-confetti tw-confetti--loop' : 'tw-confetti';
  for (let k = 0; k < n; k++) {
    const i = document.createElement('i');
    i.className = 'tw-cf';
    i.style.left = `${Math.random() * 100}%`;
    i.style.background = CONFETTI[k % CONFETTI.length]!;
    i.style.animationDuration = `${(long ? 3 + Math.random() * 3 : 2 + Math.random() * 2).toFixed(2)}s`;
    i.style.animationDelay = long
      ? `-${(Math.random() * 6).toFixed(2)}s`
      : `${(Math.random() * 0.6).toFixed(2)}s`;
    d.appendChild(i);
  }
  root.appendChild(d);
  if (!long) setTimeout(() => d.remove(), 4800);
  return d;
}

/** Vỗ tay: nhiễu lọc dải, nhịp vỗ thưa dần lên rồi tắt (2,6 giây). */
export function applause() {
  try {
    const a = ctx();
    const n = Math.floor(a.sampleRate * 2.6);
    const buf = a.createBuffer(1, n, a.sampleRate);
    const dt = buf.getChannelData(0);
    for (let i = 0; i < n; i++) {
      const t = i / a.sampleRate;
      const clap = Math.random() < 0.012 + 0.02 * Math.min(1, t * 3) ? 1 : 0;
      dt[i] = (Math.random() * 2 - 1) * (0.15 + clap * 0.9);
    }
    const src = a.createBufferSource();
    src.buffer = buf;
    const fl = a.createBiquadFilter();
    fl.type = 'bandpass';
    fl.frequency.value = 2200;
    fl.Q.value = 0.7;
    const g = a.createGain();
    const T = a.currentTime;
    g.gain.setValueAtTime(0, T);
    g.gain.linearRampToValueAtTime(0.5, T + 0.15);
    g.gain.setValueAtTime(0.5, T + 1.4);
    g.gain.linearRampToValueAtTime(0, T + 2.6);
    src.connect(fl);
    fl.connect(g);
    g.connect(a.destination);
    src.start();
  } catch {
    /* bỏ qua */
  }
}

/** Vòng quay dừng: vỗ tay và pháo giấy. */
export function winFx() {
  confetti(90);
  applause();
}

/**
 * Theo dõi góc quay của vòng khi đang quay: mỗi lần qua ranh giới một múi thì phát tiếng tích và gọi `onPeg`
 * (để kim giật). Đọc góc thật từ transform tính ra mỗi khung hình, nên khớp với đường cong giảm tốc.
 */
export function pegTrack(svg: Element, slice: number, running: () => boolean, onPeg: () => void) {
  let last: number | null = null;
  let u = 0;
  let idx = 0;
  const f = () => {
    if (!running()) return;
    const m = new DOMMatrixReadOnly(getComputedStyle(svg).transform);
    const raw = (Math.atan2(m.b, m.a) * 180) / Math.PI;
    if (last != null) u += ((raw - last + 540) % 360) - 180;
    last = raw;
    const k = Math.floor(u / slice);
    if (k !== idx) {
      idx = k;
      pegSnd();
      onPeg();
    }
    requestAnimationFrame(f);
  };
  f();
}

const NOTE: Record<string, number> = {
  G: 392,
  A: 440,
  B: 494,
  C: 523,
  D: 587,
  E: 659,
  F: 698,
  H: 784,
};
/** Câu đầu bài "Happy Birthday": nốt và độ dài (giây). */
const SONG: [string, number][] = [
  ['G', 0.4],
  ['G', 0.2],
  ['A', 0.6],
  ['G', 0.6],
  ['C', 0.6],
  ['B', 1.1],
  ['G', 0.4],
  ['G', 0.2],
  ['A', 0.6],
  ['G', 0.6],
  ['D', 0.6],
  ['C', 1.1],
  ['G', 0.4],
  ['G', 0.2],
  ['H', 0.6],
  ['E', 0.6],
  ['C', 0.6],
  ['B', 0.6],
  ['A', 0.8],
  ['F', 0.4],
  ['F', 0.2],
  ['E', 0.6],
  ['C', 0.6],
  ['D', 0.6],
  ['C', 1.2],
];

/** Phát nhạc sinh nhật; trả hàm dừng. */
export function birthdayMusic(): () => void {
  const timers: ReturnType<typeof setTimeout>[] = [];
  let stopped = false;
  try {
    const a = ctx();
    let t = 0;
    for (const [n, d] of SONG) {
      timers.push(
        setTimeout(() => {
          if (stopped) return;
          const o = a.createOscillator();
          const g = a.createGain();
          o.type = 'triangle';
          o.frequency.value = NOTE[n]!;
          g.gain.setValueAtTime(0.0001, a.currentTime);
          g.gain.exponentialRampToValueAtTime(0.18, a.currentTime + 0.03);
          g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d * 0.9);
          o.connect(g);
          g.connect(a.destination);
          o.start();
          o.stop(a.currentTime + d);
        }, t * 1000),
      );
      t += d * 0.8;
    }
  } catch {
    /* bỏ qua */
  }
  return () => {
    stopped = true;
    timers.forEach(clearTimeout);
  };
}

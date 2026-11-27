// Âm thanh khi dạy (SPEC §10.2): một âm phát tại một thời điểm, âm mới dừng âm cũ.
import type { AudioRef } from './runtime';
import { sfxOf } from '../lecture/sfx';

export interface SoundLog {
  kind: 'play' | 'tts' | 'stop' | 'end' | 'seek' | 'restart' | 'pause' | 'resume';
  /** Vị trí tua tới (0–1) của lần 'seek'. */
  at?: number;
  /** Thời điểm tua tới (giây) khi tua theo dòng script. */
  t?: number;
  src?: string;
  source?: string | null;
}

const PRESS_TONES: Record<string, { type: OscillatorType; from: number; to: number; ms: number }> =
  {
    click: { type: 'square', from: 900, to: 500, ms: 45 },
    pop: { type: 'sine', from: 420, to: 880, ms: 90 },
    tick: { type: 'triangle', from: 1600, to: 1400, ms: 30 },
    // Phản hồi quiz: đúng (lên giọng), sai (xuống giọng).
    ok: { type: 'sine', from: 660, to: 1320, ms: 220 },
    no: { type: 'sawtooth', from: 300, to: 160, ms: 240 },
  };

export class Sound {
  private el: HTMLAudioElement | null = null;
  private stopCurrent: (() => void) | null = null;
  private owner: object | null = null;
  /** Phát lại từ đầu âm giọng máy đang phát (tệp âm thì tua về 0). */
  private again: (() => void) | null = null;
  private listeners = new Set<() => void>();
  /** Đối tượng có âm đang phát (để đổi biểu tượng). */
  playing: string | null = null;
  /** Tham chiếu tệp âm đang phát ("asset:<id>" hoặc link); null khi không phát hoặc là giọng máy. */
  current: string | null = null;
  /** Âm của lần `play` gần nhất (tệp hoặc giọng máy), cho nhật ký sự kiện học tập. */
  ref: AudioRef | null = null;
  /** Nhật ký cho kiểm tự động. */
  log: SoundLog[] = [];
  /** Các lần phát âm bấm chung của theme (cho kiểm tự động). */
  presses: string[] = [];
  private ctx: AudioContext | null = null;

  /**
   * Âm bấm chung của theme (SPEC §10.2): tiếng ngắn tạo bằng máy, không phải media
   * nên không dừng âm đang phát.
   */
  press(name: string) {
    const tone = PRESS_TONES[name];
    if (!tone) return;
    this.presses.push(name);
    if (typeof AudioContext === 'undefined') return;
    try {
      const ctx = (this.ctx ??= new AudioContext());
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.from, t);
      osc.frequency.exponentialRampToValueAtTime(tone.to, t + tone.ms / 1000);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + tone.ms / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + tone.ms / 1000);
    } catch {
      /* trình duyệt chặn âm: bỏ qua */
    }
  }

  /**
   * Âm phản hồi có sẵn (src/lecture/sfx.ts): vài nốt nối nhau, tạo bằng máy. Là tiếng ngắn nên không
   * dừng âm đang phát (như âm bấm chung).
   */
  sfx(id: string) {
    const fx = sfxOf(id);
    if (!fx) return;
    this.presses.push(`sfx:${id}`);
    if (typeof AudioContext === 'undefined') return;
    try {
      const ctx = (this.ctx ??= new AudioContext());
      const t0 = ctx.currentTime;
      for (const note of fx.notes) {
        const t = t0 + note.at / 1000;
        const end = t + note.ms / 1000;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = note.type ?? 'sine';
        osc.frequency.setValueAtTime(note.from, t);
        if (note.to) osc.frequency.exponentialRampToValueAtTime(note.to, end);
        gain.gain.setValueAtTime(0.12 * (note.vol ?? 1), t);
        gain.gain.exponentialRampToValueAtTime(0.001, end);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(end);
      }
    } catch {
      /* trình duyệt chặn âm: bỏ qua */
    }
  }

  /** Tệp âm phản hồi của course (người soạn tải lên): phát riêng, không dừng âm đang phát. */
  clip(src: string | null) {
    if (!src) return;
    this.presses.push('clip');
    if (typeof Audio === 'undefined') return;
    try {
      void new Audio(src).play().catch(() => undefined);
    } catch {
      /* trình duyệt chặn âm: bỏ qua */
    }
  }

  /** Giải phóng khi thoát trình dạy. */
  dispose() {
    this.stop();
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getPlaying = () => this.playing;
  private setPlaying(id: string | null) {
    if (this.playing === id) return;
    this.playing = id;
    this.listeners.forEach((l) => l());
  }

  /** Một nguồn âm khác (video, layer Audio) sắp phát: dừng âm đang phát, nhớ cách dừng nguồn mới. */
  claim(owner: object, stop: () => void) {
    // Cùng một nguồn phát tiếp (tạm dừng rồi phát lại): không tự dừng chính nó.
    if (this.owner === owner) return;
    const prev = this.stopCurrent;
    this.stopCurrent = null;
    prev?.();
    this.setPlaying(null);
    this.owner = owner;
    this.stopCurrent = stop;
    this.log.push({ kind: 'play', src: 'media', source: null });
  }

  /** Phát âm của đối tượng; bấm lại đối tượng đang phát thì dừng. */
  play(
    ref: AudioRef,
    resolve: (ref: string) => string | null,
    source: string | null,
    onEnd: () => void,
    /** Card Đọc (0.10.27): chỉ phát khoảng [t0, t1] giây của tệp (một đoạn / câu / từ). */
    range?: [number, number],
  ) {
    if (source && this.playing === source) return this.stop();
    this.stop();
    this.ref = ref;
    this.from = range ? range[0] : 0;
    if (typeof ref !== 'string') {
      this.log.push({ kind: 'tts', src: ref.tts, source });
      if (typeof speechSynthesis === 'undefined') return;
      const u = new SpeechSynthesisUtterance(ref.tts);
      u.onend = () => {
        this.log.push({ kind: 'end', source });
        if (this.playing === source) this.setPlaying(null);
        onEnd();
      };
      this.stopCurrent = () => speechSynthesis.cancel();
      this.again = () => {
        this.stop();
        this.play(ref, resolve, source, onEnd, range);
      };
      this.setPlaying(source);
      speechSynthesis.speak(u);
      return;
    }
    const src = resolve(ref);
    this.log.push({ kind: 'play', src: ref, source });
    if (!src) return;
    const el = new Audio(src);
    this.el = el;
    this.current = ref;
    this.applyRate(el, ref);
    el.onended = () => {
      if (this.el !== el) return;
      this.el = null;
      this.current = null;
      this.stopCurrent = null;
      this.log.push({ kind: 'end', source });
      this.setPlaying(null);
      onEnd();
    };
    this.stopCurrent = () => {
      el.onended = null;
      el.pause();
      if (this.el === el) {
        this.el = null;
        this.current = null;
      }
    };
    this.setPlaying(source);
    const start = () =>
      void el.play().catch(() => {
        /* trình duyệt chặn phát hoặc tệp hỏng: bỏ qua */
      });
    if (!range) return start();
    // Phát một khoảng: tua tới đầu khoảng rồi mới phát, tới cuối khoảng thì dừng như hết tệp.
    const [a, b] = range;
    const go = () => {
      el.currentTime = a;
      start();
    };
    if (el.readyState >= 1) go();
    else el.addEventListener('loadedmetadata', go, { once: true });
    const tick = () => {
      if (this.el !== el) return;
      if (!el.paused && el.currentTime >= b) {
        el.pause();
        el.onended?.(new Event('ended'));
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  /** Đầu khoảng đang phát (Nghe lại về đây). */
  private from = 0;

  /** Tốc độ phát đã chọn của từng tệp (SPEC §11.7); tệp không chọn thì 1. */
  private rates = new Map<string, number>();
  rateOf = (ref: string) => this.rates.get(ref) ?? 1;
  setRate = (ref: string, rate: number) => {
    this.rates.set(ref, rate);
    if (this.el && this.current === ref) this.applyRate(this.el, ref);
  };
  private applyRate(el: HTMLAudioElement, ref: string) {
    const rate = this.rateOf(ref);
    // Đổi tốc độ nhưng giữ cao độ giọng. `defaultPlaybackRate` để tải tệp xong không đặt lại tốc độ.
    el.preservesPitch = true;
    el.defaultPlaybackRate = rate;
    el.playbackRate = rate;
  }
  /** Thẻ âm đang phát (cho kiểm tự động đọc đồng hồ, tốc độ). */
  element = () => this.el;

  /** Vị trí của tệp âm đang phát (giây); null khi không có hoặc là giọng máy (không tua được). */
  position = (): { t: number; d: number } | null => {
    const el = this.el;
    if (!el) return null;
    return { t: el.currentTime || 0, d: Number.isFinite(el.duration) ? el.duration : 0 };
  };
  /** Tua tệp âm đang phát tới vị trí `frac` (0–1). */
  seek = (frac: number) => {
    const el = this.el;
    const at = Math.max(0, Math.min(1, frac));
    this.log.push({ kind: 'seek', at, source: this.playing });
    if (el && Number.isFinite(el.duration)) el.currentTime = at * el.duration;
  };
  /** Tua tệp âm đang phát tới `t` giây (bấm một dòng script); đang tạm dừng thì phát tiếp. */
  seekTime = (t: number) => {
    const el = this.el;
    if (!el) return;
    const at = Math.max(0, t);
    this.log.push({ kind: 'seek', t: at, source: this.playing });
    if (el.readyState >= 1) el.currentTime = at;
    else el.addEventListener('loadedmetadata', () => (el.currentTime = at), { once: true });
    if (el.paused) {
      void el.play().catch(() => undefined);
      this.listeners.forEach((l) => l());
    }
  };
  /** Nghe lại từ đầu âm đang phát. */
  restart = () => {
    this.log.push({ kind: 'restart', source: this.playing });
    const el = this.el;
    if (el) {
      el.currentTime = this.from;
      void el.play().catch(() => undefined);
    } else this.again?.();
  };

  /** Âm đang phát có đang tạm dừng không. */
  isPaused = (): boolean => {
    if (this.el) return this.el.paused;
    return this.playing !== null && this.ttsPaused;
  };
  private ttsPaused = false;
  /** Tạm dừng / phát tiếp âm đang phát (vẫn giữ vị trí, khác với dừng hẳn). */
  togglePause = () => {
    if (this.playing === null) return;
    const el = this.el;
    if (el) {
      if (el.paused) void el.play().catch(() => undefined);
      else el.pause();
      this.log.push({ kind: el.paused ? 'pause' : 'resume', source: this.playing });
    } else if (typeof speechSynthesis !== 'undefined') {
      this.ttsPaused = !this.ttsPaused;
      if (this.ttsPaused) speechSynthesis.pause();
      else speechSynthesis.resume();
      this.log.push({ kind: this.ttsPaused ? 'pause' : 'resume', source: this.playing });
    }
    this.listeners.forEach((l) => l());
  };

  stop() {
    this.ttsPaused = false;
    const prev = this.stopCurrent;
    this.stopCurrent = null;
    this.again = null;
    this.owner = null;
    if (prev) {
      prev();
      this.log.push({ kind: 'stop' });
    }
    this.setPlaying(null);
  }
}

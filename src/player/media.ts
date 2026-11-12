// Âm thanh khi dạy (SPEC §10.2): một âm phát tại một thời điểm, âm mới dừng âm cũ.
import type { AudioRef } from './runtime';

export interface SoundLog {
  kind: 'play' | 'tts' | 'stop' | 'end';
  src?: string;
  source?: string | null;
}

export class Sound {
  private el: HTMLAudioElement | null = null;
  private stopCurrent: (() => void) | null = null;
  private owner: object | null = null;
  private listeners = new Set<() => void>();
  /** Đối tượng có âm đang phát (để đổi biểu tượng). */
  playing: string | null = null;
  /** Nhật ký cho kiểm tự động. */
  log: SoundLog[] = [];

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
  ) {
    if (source && this.playing === source) return this.stop();
    this.stop();
    if (typeof ref !== 'string') {
      this.log.push({ kind: 'tts', src: ref.tts, source });
      if (typeof speechSynthesis === 'undefined') return;
      const u = new SpeechSynthesisUtterance(ref.tts);
      u.onend = () => {
        if (this.playing === source) this.setPlaying(null);
        this.log.push({ kind: 'end', source });
        onEnd();
      };
      this.stopCurrent = () => speechSynthesis.cancel();
      this.setPlaying(source);
      speechSynthesis.speak(u);
      return;
    }
    const src = resolve(ref);
    this.log.push({ kind: 'play', src: ref, source });
    if (!src) return;
    const el = new Audio(src);
    this.el = el;
    el.onended = () => {
      if (this.el !== el) return;
      this.el = null;
      this.stopCurrent = null;
      this.setPlaying(null);
      this.log.push({ kind: 'end', source });
      onEnd();
    };
    this.stopCurrent = () => {
      el.onended = null;
      el.pause();
      if (this.el === el) this.el = null;
    };
    this.setPlaying(source);
    void el.play().catch(() => {
      /* trình duyệt chặn phát hoặc tệp hỏng: bỏ qua */
    });
  }

  stop() {
    const prev = this.stopCurrent;
    this.stopCurrent = null;
    this.owner = null;
    if (prev) {
      prev();
      this.log.push({ kind: 'stop' });
    }
    this.setPlaying(null);
  }
}

// Bộ điều khiển phát của video trong khung tương tác (SPEC §11.7): cùng giao diện với tệp âm nên thanh phát, tốc
// độ và tô script dùng nguyên; vị trí lấy từ đồng hồ của chính video.
import type { TrackAudio } from '../lecture/track';
import type { Sound } from './media';

export function videoTrack(
  find: () => HTMLVideoElement | null,
  sound: Sound,
  ref: string,
): TrackAudio {
  const play = (el: HTMLVideoElement) => void el.play().catch(() => undefined);
  const seekTo = (el: HTMLVideoElement, t: number) => {
    if (el.readyState >= 1) el.currentTime = t;
    else el.addEventListener('loadedmetadata', () => (el.currentTime = t), { once: true });
  };
  return {
    state: () => {
      const el = find();
      // Chưa phát lần nào thì chưa tô dòng nào.
      if (!el || (el.paused && !el.currentTime)) return null;
      return {
        paused: el.paused,
        t: el.currentTime,
        d: Number.isFinite(el.duration) ? el.duration : 0,
      };
    },
    play: () => {
      const el = find();
      if (el) play(el);
    },
    pause: () => find()?.pause(),
    stop: () => {
      const el = find();
      if (!el) return;
      el.pause();
      el.currentTime = 0;
    },
    reset: () => {
      const el = find();
      if (!el) return;
      el.currentTime = 0;
      play(el);
    },
    seek: (frac) => {
      const el = find();
      if (el && Number.isFinite(el.duration))
        el.currentTime = Math.max(0, Math.min(1, frac)) * el.duration;
    },
    jump: (t) => {
      const el = find();
      if (!el) return;
      seekTo(el, Math.max(0, t));
      if (el.paused) play(el);
    },
    rate: () => sound.rateOf(ref),
    setRate: (rate) => {
      sound.setRate(ref, rate);
      const el = find();
      if (!el) return;
      el.preservesPitch = true;
      el.defaultPlaybackRate = rate;
      el.playbackRate = rate;
    },
  };
}

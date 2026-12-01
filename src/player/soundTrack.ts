// Điều khiển một tệp âm bằng bộ phát chung (một âm một lúc). Dùng cho trình dạy và khung sửa.
import type { TrackAudio } from '../lecture/track';
import type { Sound } from './media';

export function soundTrack(
  sound: Sound,
  resolve: (ref: string) => string | null,
  ref: string,
  source: string | null,
  onEnd?: () => void,
): TrackAudio {
  const mine = () => sound.current === ref;
  const play = () => sound.play(ref, resolve, source, onEnd ?? (() => undefined));
  return {
    state: () => {
      if (!mine()) return null;
      const p = sound.position();
      return { paused: sound.isPaused(), t: p?.t ?? 0, d: p?.d ?? 0 };
    },
    play: () => {
      if (!mine()) play();
      else if (sound.isPaused()) sound.togglePause();
    },
    pause: () => {
      if (mine() && !sound.isPaused()) sound.togglePause();
    },
    stop: () => {
      if (mine()) sound.stop();
    },
    reset: () => (mine() ? sound.restart() : play()),
    seek: (frac) => {
      if (mine()) sound.seek(frac);
    },
    jump: (t) => {
      if (!mine()) play();
      sound.seekTime(t);
    },
    rate: () => sound.rateOf(ref),
    setRate: (rate) => sound.setRate(ref, rate),
  };
}

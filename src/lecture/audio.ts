// Âm của đối tượng (SPEC §3, §10.2): danh sách `audios`, âm n đi với hình / nội dung n.
import type { Obj } from '../core/types';

export type AudioRef = string | { tts: string };

/**
 * Âm của nội dung thứ `index`: một âm thì dùng chung; từ âm thứ hai, âm n đi với hình / nội dung n
 * (ô trống hoặc thiếu thì dùng âm 1). Audio và Video tự phát nên không tính.
 */
export function objAudio(o: Obj, index = 0): AudioRef | null {
  if (o.type === 'audio' || o.type === 'video') return null;
  const list = o.audios ?? [];
  const a = list[index] ?? list[0] ?? null;
  if (typeof a === 'string') return a || null;
  if (a && typeof a.tts === 'string' && a.tts) return { tts: a.tts };
  return null;
}
/** Đối tượng có ít nhất một âm. */
export const hasAudios = (o: Obj) =>
  o.type !== 'audio' && o.type !== 'video' && (o.audios ?? []).some(Boolean);

/** Điều khiển âm đang phát khi dạy: vị trí (giây), tua, nghe lại. */
export interface AudioCtl {
  position: () => { t: number; d: number } | null;
  seek: (frac: number) => void;
  restart: () => void;
  /** Tạm dừng / phát tiếp âm đang phát (không dừng hẳn). */
  togglePause?: () => void;
  isPaused?: () => boolean;
  /** Tệp âm đang phát có script (SPEC §12.4) thì có nút Script; bấm mở khung script. */
  hasScript?: () => boolean;
  openScript?: () => void;
}

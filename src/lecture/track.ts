// Điều khiển một tệp âm khi dạy (trình dạy cấp, dùng chung cơ chế "một âm một lúc").

export interface TrackState {
  paused: boolean;
  /** Vị trí (giây) theo đồng hồ của tệp âm. */
  t: number;
  d: number;
}

export interface ScriptAudio {
  /** Tệp đang phát (kể cả đang tạm dừng) thì có vị trí; không thì null. */
  state: () => TrackState | null;
  play: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
  seek: (frac: number) => void;
  /** Nhảy tới `t` giây (bấm một dòng): chưa phát thì phát. */
  jump: (t: number) => void;
}

/** Thanh phát đặt trên slide (SPEC §11.7): thêm tốc độ phát của riêng tệp đó. */
export interface TrackAudio extends ScriptAudio {
  rate: () => number;
  setRate: (rate: number) => void;
}

/** Ba tốc độ của thanh phát; giữ cao độ giọng. */
export const SPEEDS = [
  { rate: 0.8, name: 'Chậm', label: '0,8×', icon: 'turtle' },
  { rate: 1, name: 'Vừa', label: '1×', icon: 'walk' },
  { rate: 1.2, name: 'Nhanh', label: '1,2×', icon: 'rabbit' },
] as const;

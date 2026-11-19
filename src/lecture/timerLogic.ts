// Đồng hồ của Task (bản 10, mốc 10 đợt 5): hàm thuần cho đếm ngược.

/** Chữ đồng hồ "m:ss" từ số giây còn lại (làm tròn lên để 0,4 giây vẫn hiện 0:01). */
export function clockText(left: number): string {
  const s = Math.max(0, Math.ceil(left));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Trạng thái đếm: đã chạy bao lâu trước lần bấm chạy gần nhất, và mốc bắt đầu (null = đang dừng). */
export interface TimerRun {
  spent: number;
  since: number | null;
}
/** Số giây còn lại ở thời điểm `now` (ms). */
export const timeLeft = (sec: number, run: TimerRun, now: number): number =>
  Math.max(0, sec - run.spent - (run.since === null ? 0 : (now - run.since) / 1000));
/** Bấm chạy / dừng. */
export function toggleTimer(sec: number, run: TimerRun, now: number): TimerRun {
  if (run.since !== null) return { spent: sec - timeLeft(sec, run, now), since: null };
  return { spent: run.spent, since: now };
}

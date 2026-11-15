// Tùy chọn của UI app (không phải dữ liệu course): chế độ sáng/tối, độ rộng và trạng thái thu/mở.
// Lưu trong localStorage; mọi truy cập bọc try/catch để app vẫn chạy khi bị chặn.
export type UiMode = 'light' | 'dark';

export function readPref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`sc.${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writePref(key: string, value: unknown): void {
  try {
    localStorage.setItem(`sc.${key}`, JSON.stringify(value));
  } catch {
    /* bỏ qua */
  }
}

export function systemMode(): UiMode {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyMode(mode: UiMode): void {
  document.documentElement.dataset.uiTheme = mode;
}

/** Giảm chuyển động: theo hệ điều hành, luôn giảm, hoặc không giảm. */
export type MotionPref = 'auto' | 'reduce' | 'full';
export function applyMotion(pref: MotionPref): void {
  if (pref === 'auto') delete document.documentElement.dataset.motion;
  else document.documentElement.dataset.motion = pref;
}
export function initMotion(): MotionPref {
  const pref = readPref<MotionPref>('motion', 'auto');
  applyMotion(pref);
  return pref;
}
export function setMotion(pref: MotionPref): void {
  writePref('motion', pref);
  applyMotion(pref);
}

export function initMode(): UiMode {
  const mode = readPref<UiMode | null>('mode', null) ?? systemMode();
  applyMode(mode);
  return mode;
}

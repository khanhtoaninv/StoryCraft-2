// Nút nghe ở góc đối tượng có âm (SPEC §10.2): bấm lần 1 phát, lần 2 dừng. Đang phát mà rê chuột
// (hoặc đưa tiêu điểm) vào thì hiện thanh thời gian để tua, Tạm dừng, nghe lại, và nút Script
// khi tệp âm có script (SPEC §12.4). Thanh điều khiển dùng chung cho đối tượng Audio.
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import type { Theme } from '../core/types';
import type { AudioCtl } from './audio';
import { LectureIcon } from './icons';
import { colorOf, speakerColors } from './theme';

const stop = (e: SyntheticEvent) => e.stopPropagation();
/** Chặn sự kiện trong vùng điều khiển lan ra đối tượng (bấm đối tượng làm việc của đối tượng). */
export const stopEvents = {
  onPointerDown: stop,
  onPointerUp: stop,
  onClick: stop,
  onDoubleClick: stop,
};

/**
 * Giữ bảng điều khiển trong khung slide: bảng mở về phía mặc định (theo vị trí nút); nếu tràn ra
 * ngoài khung (nút sát lề) thì lật sang phía bên kia của nút / đối tượng, còn tràn thì đẩy vào trong.
 * Đo lại mỗi khi bảng hiện ra (ResizeObserver báo khi bảng đổi từ ẩn sang hiện).
 */
export function fitCtl(el: HTMLElement) {
  el.style.transform = '';
  const frame = el.closest('.lt-frame') as HTMLElement | null;
  const anchor = (el.closest('.lt-badge--btn')?.querySelector('.lt-badge__btn') ??
    el.closest('.lt-obj')) as HTMLElement | null;
  if (!frame || !anchor || !el.offsetWidth) return;
  const b = el.getBoundingClientRect();
  const f = frame.getBoundingClientRect();
  const a = anchor.getBoundingClientRect();
  const scale = b.width / el.offsetWidth || 1;
  let dx = 0;
  if (b.left < f.left || b.right > f.right) {
    // Lật sang phía kia của nút / đối tượng.
    dx = b.right <= a.left + 1 ? a.right - b.left : a.left - b.right;
    const left = b.left + dx;
    const right = b.right + dx;
    if (left < f.left) dx += f.left - left;
    else if (right > f.right) dx -= right - f.right;
  }
  el.dataset.flip = dx ? '1' : '';
  if (dx) el.style.transform = `translateX(${dx / scale}px)`;
}

/** Bảng điều khiển âm đang phát: thanh thời gian, Tạm dừng, Nghe lại, Script. */
export function AudioCtlBar({
  ctl,
  playing,
  u,
  theme,
  tint,
}: {
  ctl: AudioCtl;
  playing: boolean;
  u: number;
  theme: Theme;
  /** Màu icon, thanh thời gian, viền (đồng bộ 10: theo màu viền của nút); vắng mặt = `primary`. */
  tint?: string;
}) {
  const [at, setAt] = useState<{ t: number; d: number } | null>(null);
  const [paused, setPaused] = useState(false);
  const [script, setScript] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => fitCtl(el));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const read = () => {
      setAt(ctl.position());
      setPaused(!!ctl.isPaused?.());
      setScript(!!ctl.hasScript?.());
    };
    read();
    const timer = setInterval(read, 150);
    return () => {
      clearInterval(timer);
      setAt(null);
      setPaused(false);
      setScript(false);
    };
  }, [playing, ctl]);
  const size = 44 * u;
  const primary = tint ?? colorOf(theme, 'primary');
  const frac = at && at.d > 0 ? Math.min(1, at.t / at.d) : 0;
  const small = { width: size * 0.7, height: size * 0.7, color: primary };
  return (
    <span
      ref={ref}
      className="lt-badge__ctl"
      data-testid="audio-ctl"
      style={{
        height: size,
        gap: 6 * u,
        padding: `0 ${10 * u}px`,
        borderRadius: size / 2,
        background: colorOf(theme, 'card'),
        color: colorOf(theme, 'ink'),
        border: `${Math.max(1, 2 * u)}px solid ${primary}`,
      }}
    >
      {at && at.d > 0 && (
        <input
          type="range"
          className="lt-badge__bar"
          aria-label="Vị trí phát"
          min={0}
          max={1000}
          value={Math.round(frac * 1000)}
          style={{ width: 160 * u, accentColor: primary }}
          onChange={(e) => {
            ctl.seek(Number(e.target.value) / 1000);
            setAt(ctl.position());
          }}
        />
      )}
      {ctl.togglePause && (
        <button
          type="button"
          className="lt-badge__again"
          data-testid="audio-pause"
          aria-label={paused ? 'Phát tiếp' : 'Tạm dừng'}
          title={paused ? 'Phát tiếp' : 'Tạm dừng'}
          aria-pressed={paused}
          style={small}
          onClick={() => {
            ctl.togglePause?.();
            setPaused(!!ctl.isPaused?.());
          }}
        >
          <LectureIcon name={paused ? 'play' : 'pause'} />
        </button>
      )}
      <button
        type="button"
        className="lt-badge__again"
        aria-label="Nghe lại từ đầu"
        title="Nghe lại từ đầu"
        style={small}
        onClick={() => ctl.restart()}
      >
        <LectureIcon name="replay" />
      </button>
      {script && ctl.openScript && (
        <button
          type="button"
          className="lt-badge__again"
          data-testid="audio-script"
          aria-label="Script"
          title="Script"
          style={small}
          onClick={() => ctl.openScript?.()}
        >
          <LectureIcon name="script" />
        </button>
      )}
    </span>
  );
}

export function AudioBadge({
  id,
  pos,
  playing,
  disabled,
  u,
  theme,
  onToggle,
  ctl,
  behind = null,
}: {
  id: string;
  pos: string;
  playing: boolean;
  disabled?: boolean;
  /** Đơn vị co theo khung (px logic). */
  u: number;
  theme: Theme;
  onToggle: (id: string) => void;
  ctl?: AudioCtl;
  /** Màu nền của khối mang nút (#RRGGBB); null khi khối có ảnh hoặc không nền. */
  behind?: string | null;
}) {
  const size = 44 * u;
  // Màu theo màu nền khối (đồng bộ 10); đang phát: đảo màu (xem `speakerColors`).
  const sc = speakerColors(theme, behind, playing);
  return (
    <span
      className="lt-badge lt-badge--btn"
      data-badge="audio"
      data-pos={pos}
      data-playing={playing ? '1' : undefined}
      style={{ margin: 6 * u, height: size, fontSize: 16 * u }}
      {...stopEvents}
    >
      <button
        type="button"
        className="lt-badge__btn"
        data-badge-btn={id}
        aria-label={playing ? 'Dừng âm' : 'Nghe'}
        aria-pressed={playing}
        disabled={disabled}
        style={{
          width: size,
          height: size,
          padding: 9 * u,
          background: sc.bg,
          color: sc.fg,
          border: `${Math.max(1, 2 * u)}px solid ${sc.border}`,
          boxShadow: `0 ${u}px ${4 * u}px ${sc.shadow}`,
        }}
        onClick={() => onToggle(id)}
      >
        {/* Đang phát: nút thành Stop (bấm để tắt hẳn). Tạm dừng nằm ở bảng điều khiển bên cạnh. */}
        <LectureIcon name={playing ? 'stop' : 'volume'} />
      </button>
      {playing && ctl && (
        <AudioCtlBar ctl={ctl} playing={playing} u={u} theme={theme} tint={sc.ctl} />
      )}
    </span>
  );
}

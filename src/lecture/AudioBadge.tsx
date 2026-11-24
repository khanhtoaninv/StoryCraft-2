// Nút nghe ở góc đối tượng có âm (SPEC §10.2): bấm lần 1 phát, lần 2 dừng. Đang phát mà rê chuột
// (hoặc đưa tiêu điểm) vào thì hiện thanh thời gian để tua, Tạm dừng, nghe lại, và nút Script
// khi tệp âm có script (SPEC §12.4). Thanh điều khiển dùng chung cho đối tượng Audio.
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { createPortal } from 'react-dom';
import type { Theme } from '../core/types';
import { roleSize, typeOf } from '../core/typeScale';
import type { AudioCtl } from './audio';
import { LectureIcon } from './icons';
import { colorOf, speakerColors } from './theme';

const stop = (e: SyntheticEvent) => e.stopPropagation();
/** Chặn sự kiện trong vùng điều khiển lan ra đối tượng (bấm đối tượng làm việc của đối tượng). */
/** Đợt 26: cỡ chữ của thanh âm (thời gian, nhãn) theo vai trò Phụ của thang; course cũ giữ 16 đơn vị. */
function audioFont(theme: Theme | undefined, u: number): number {
  const type = typeOf(theme);
  return (type ? roleSize(type, 'aux') : 16) * u;
}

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

/**
 * Vẽ thanh điều khiển của nút loa thẳng trong khung slide (`.lt-frame`, cùng hệ tọa độ logic nên co giãn theo
 * khung) với z-index rất cao, ngoài mọi layer và đối tượng: không bị đối tượng, Block hay layer khác che (đồng
 * bộ 10, D2 / Tự quyết 16). Đặt cạnh nút `anchor` (mở về phía `side`), giữ trong khung (lật sang phía kia
 * rồi đẩy vào). Hiện khi rê chuột / đưa tiêu điểm vào nút hoặc vào chính thanh; rời cả hai thì ẩn (trễ ngắn
 * để chuột kịp đi từ nút sang thanh).
 */
function TopCtl({
  anchor,
  side,
  size,
  children,
}: {
  anchor: HTMLElement | null;
  /** Phía của thanh so với nút: 'l' = bên trái nút, 'r' = bên phải. */
  side: 'l' | 'r';
  /** Cao của thanh (px logic): thanh thẳng hàng với nút. */
  size: number;
  children: ReactNode;
}) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const hold = useCallback((on: boolean) => {
    window.clearTimeout(timer.current);
    if (on) setHover(true);
    else timer.current = window.setTimeout(() => setHover(false), 120);
  }, []);
  useEffect(() => {
    if (!anchor) return;
    const enter = () => hold(true);
    // Chuột đi từ nút sang chính thanh (vẽ qua portal, nằm ngoài nút theo DOM) thì không ẩn.
    const leave = (e: Event) => {
      const to = (e as PointerEvent).relatedTarget as Node | null;
      if (to && barRef.current?.contains(to)) return;
      hold(false);
    };
    const on = (e: Event) => setFocus((e.target as HTMLElement).matches(':focus-visible'));
    const off = () => setFocus(false);
    const host = anchor.closest<HTMLElement>('.lt-badge--btn') ?? anchor;
    // Thanh chỉ có khi đang phát: chuột đã nằm sẵn trên nút từ lúc bấm (không có `pointerenter` mới) thì hiện ngay.
    queueMicrotask(() => host.matches(':hover') && hold(true));
    host.addEventListener('pointerenter', enter);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('focusin', on);
    host.addEventListener('focusout', off);
    return () => {
      window.clearTimeout(timer.current);
      host.removeEventListener('pointerenter', enter);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('focusin', on);
      host.removeEventListener('focusout', off);
    };
  }, [anchor, hold]);
  const show = hover || focus;
  const frame = anchor?.closest<HTMLElement>('.lt-frame') ?? null;
  // Đặt thanh theo tọa độ logic của khung (ghi thẳng vào style, như `fitCtl`): cạnh nút, thẳng mép trên.
  // Thanh đổi bề rộng khi có thanh thời gian (đo lại bằng ResizeObserver) nên đặt lại mỗi lần đổi cỡ.
  const place = () => {
    const bar = barRef.current;
    if (!show || !bar || !frame || !anchor) return;
    const f = frame.getBoundingClientRect();
    const k = f.width / (frame.offsetWidth || 1) || 1;
    const a = anchor.getBoundingClientRect();
    const w = bar.offsetWidth;
    const h = bar.offsetHeight || size;
    const W = frame.offsetWidth;
    const H = frame.offsetHeight;
    const aL = (a.left - f.left) / k;
    const aR = (a.right - f.left) / k;
    let left = side === 'l' ? aL - w : aR;
    if (left < 0 || left + w > W) left = side === 'l' ? aR : aL - w; // lật sang phía kia của nút
    left = Math.max(0, Math.min(left, W - w));
    const top = Math.max(0, Math.min((a.top - f.top) / k, H - h));
    bar.style.left = `${left}px`;
    bar.style.top = `${top}px`;
    bar.style.visibility = 'visible';
    const flipped = left !== (side === 'l' ? aL - w : aR) ? '1' : '';
    bar.dataset.flip = flipped;
    const inner = bar.querySelector<HTMLElement>('[data-testid="audio-ctl"]');
    if (inner) inner.dataset.flip = flipped;
  };
  const placeRef = useRef(place);
  useLayoutEffect(() => {
    placeRef.current = place;
    place();
  });
  useEffect(() => {
    const bar = barRef.current;
    if (!show || !bar || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => placeRef.current());
    ro.observe(bar);
    return () => ro.disconnect();
  }, [show, frame]);
  // Rê chuột trên chính thanh: dùng sự kiện gốc (thứ tự `pointerleave` của nút và `pointerenter` của thanh
  // không đổi), không dùng `onPointerEnter` của React (xử lý sớm hơn `pointerleave` gốc của nút, nên
  // không hủy được hẹn giờ ẩn do nút đặt sau đó).
  useEffect(() => {
    const bar = barRef.current;
    if (!show || !bar) return;
    const enter = () => hold(true);
    const leave = (e: PointerEvent) => {
      const to = e.relatedTarget as Node | null;
      const host = anchor?.closest<HTMLElement>('.lt-badge--btn') ?? anchor;
      if (to && host?.contains(to)) return;
      hold(false);
    };
    bar.addEventListener('pointerenter', enter);
    bar.addEventListener('pointerleave', leave);
    return () => {
      bar.removeEventListener('pointerenter', enter);
      bar.removeEventListener('pointerleave', leave);
    };
  }, [show, anchor, hold]);
  if (!show || !frame) return null;
  return createPortal(
    <div
      ref={barRef}
      className="lt-top__ctl"
      data-testid="audio-ctl-host"
      style={{
        left: 0,
        top: 0,
        height: size,
        visibility: 'hidden',
        fontSize: 16 * (size / 44),
      }}
      {...stopEvents}
    >
      {children}
    </div>,
    frame,
  );
}

/** Bảng điều khiển âm đang phát: thanh thời gian, Tạm dừng, Nghe lại, Script. */
export function AudioCtlBar({
  ctl,
  playing,
  u,
  theme,
  tint,
  shown,
}: {
  ctl: AudioCtl;
  playing: boolean;
  u: number;
  theme: Theme;
  /** Vẽ ở lớp trên cùng (đã tự hiện / ẩn theo rê chuột): luôn hiện, đặt theo luồng thường. */
  shown?: boolean;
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
      data-shown={shown ? '1' : undefined}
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
  const [btn, setBtn] = useState<HTMLButtonElement | null>(null);
  return (
    <span
      className="lt-badge lt-badge--btn"
      data-badge="audio"
      data-pos={pos}
      data-playing={playing ? '1' : undefined}
      style={{ margin: 6 * u, height: size, fontSize: audioFont(theme, u) }}
      {...stopEvents}
    >
      <button
        type="button"
        className="lt-badge__btn"
        ref={setBtn}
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
        // Thanh điều khiển vẽ ở lớp trên cùng của khung slide: không bị đối tượng, Block hay layer khác che.
        <TopCtl anchor={btn} side={pos.endsWith('r') ? 'l' : 'r'} size={size}>
          <AudioCtlBar ctl={ctl} playing={playing} u={u} theme={theme} tint={sc.ctl} shown />
        </TopCtl>
      )}
    </span>
  );
}

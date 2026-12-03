// Chiếu bài HTML (SPEC §16c; mốc 11 đợt 7; khung và viên nhộng ở 0.12.86, bản phác docs/ban-phac/html/ban-phac-html.html
// mục 2c, 2d): nội dung phủ kín màn, không có header. Một biểu tượng tròn nổi; bấm thì thanh "viên nhộng" vươn ra
// hai bên với lệnh của bài HTML. Kéo biểu tượng vào một trong 5 điểm (không có góc trên phải: chỗ nút của bài).
// Khung chạy sandbox ở gốc riêng nên bài không đọc được cookie, dữ liệu của app; không thu dữ liệu từ bài.
// Công cụ trình chiếu và quản lớp (mục 13) sẽ đặt thêm vào viên nhộng này.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { StorylineInfo } from '../core/serverLib';
import { Icon, type IconName } from '../ui/Icon';
import { goBack } from './navBack';
import { libApi } from './ctx';
import { NeedSchool } from './KhoBai';
import { youtubeEmbed } from './linkEmbed';
import './account.css';
import './htmlPlay.css';

export type CapsulePos = 'top' | 'bottom' | 'left' | 'right' | 'tl';
export const CAPSULE_POS: CapsulePos[] = ['top', 'bottom', 'left', 'right', 'tl'];
const POS_KEY = 'sc-html-pos';
const POS_NAME: Record<CapsulePos, string> = {
  top: 'giữa cạnh trên',
  bottom: 'giữa cạnh dưới',
  left: 'giữa cạnh trái',
  right: 'giữa cạnh phải',
  tl: 'góc trên trái',
};
/** Tâm của từng điểm hút trong khung `w` × `h`. */
export function snapPoint(p: CapsulePos, w: number, h: number): [number, number] {
  return p === 'top'
    ? [w / 2, 30]
    : p === 'bottom'
      ? [w / 2, h - 30]
      : p === 'left'
        ? [30, h / 2]
        : p === 'right'
          ? [w - 30, h / 2]
          : [30, 30];
}
/** Điểm hút gần nhất với vị trí con trỏ. */
export function nearestPos(x: number, y: number, w: number, h: number): CapsulePos {
  let best: CapsulePos = 'top';
  let bd = Infinity;
  for (const p of CAPSULE_POS) {
    const [sx, sy] = snapPoint(p, w, h);
    const d = Math.hypot(sx - x, sy - y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return best;
}
const KEY_POS: Record<string, CapsulePos> = {
  ArrowUp: 'top',
  ArrowDown: 'bottom',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};
function loadPos(): CapsulePos {
  try {
    const s = localStorage.getItem(POS_KEY);
    if (CAPSULE_POS.includes(s as CapsulePos)) return s as CapsulePos;
  } catch {
    /* không đọc được thì dùng mặc định */
  }
  return 'top';
}

export function HtmlPlay({ id, onExit }: { id: string; onExit?: () => void }) {
  const lib = libApi();
  const [info, setInfo] = useState<StorylineInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);
  const [pos, setPos] = useState<CapsulePos>(loadPos);
  const [open, setOpen] = useState(true);
  const [full, setFull] = useState(false);
  const [drag, setDrag] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
    near: CapsulePos;
  } | null>(null);
  const [note, setNote] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const idle = useRef<number>(0);
  const gesture = useRef<{ x: number; y: number; on: boolean; id: number } | null>(null);
  const lastDrag = useRef(0);

  useEffect(() => {
    if (!lib) return;
    void lib.storyline(id).then(setInfo, (e: Error) => setError(e.message));
  }, [lib, id]);

  const exit = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    if (onExit) onExit();
    else goBack('#/kho');
  };

  /** Tự thu sau 5 giây không dùng (con trỏ hoặc bàn phím đang ở trong viên nhộng thì chờ). */
  const arm = useCallback(() => {
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => setOpen(false), 5000);
  }, []);
  const setOpenTimed = useCallback(
    (v: boolean) => {
      setOpen(v);
      window.clearTimeout(idle.current);
      if (v) arm();
    },
    [arm],
  );
  // Mới mở bài: viên nhộng bung 3 giây rồi thu về biểu tượng, để biết nó có đó.
  useEffect(() => {
    if (!info) return;
    const t = window.setTimeout(() => setOpen(false), 3000);
    return () => window.clearTimeout(t);
  }, [info]);
  useEffect(() => () => window.clearTimeout(idle.current), []);

  // Esc bung hoặc thu viên nhộng; thoát bài chỉ bằng nút trong viên nhộng. Khi đang toàn màn hình, Esc là của trình duyệt.
  useEffect(() => {
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) setOpenTimed(!open);
    };
    const fs = () => setFull(!!document.fullscreenElement);
    window.addEventListener('keydown', key);
    document.addEventListener('fullscreenchange', fs);
    return () => {
      window.removeEventListener('keydown', key);
      document.removeEventListener('fullscreenchange', fs);
    };
  }, [open, setOpenTimed]);

  // Chiều dài mỗi bên của viên nhộng theo cỡ khung (biến CSS `--hc-w`).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fit = () => {
      const r = el.getBoundingClientRect();
      const vertical = pos === 'left' || pos === 'right';
      const w = vertical ? Math.min(190, r.height - 80) : Math.min(190, (r.width - 70) / 2);
      el.style.setProperty('--hc-w', `${Math.max(60, Math.round(w))}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pos, info]);

  const place = (p: CapsulePos) => {
    setPos(p);
    try {
      localStorage.setItem(POS_KEY, p);
    } catch {
      /* không ghi được thì bỏ qua: chỉ mất việc nhớ vị trí */
    }
    setNote(`Đã đặt biểu tượng ở ${POS_NAME[p]}.`);
  };

  const onDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    gesture.current = { x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
  };
  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const g = gesture.current;
    const el = root.current;
    if (!g || !el) return;
    if (!g.on && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) {
      g.on = true;
      e.currentTarget.setPointerCapture(g.id);
      setOpen(false);
      window.clearTimeout(idle.current);
    }
    if (!g.on) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    setDrag({ x, y, w: r.width, h: r.height, near: nearestPos(x, y, r.width, r.height) });
  };
  const onUp = () => {
    const g = gesture.current;
    gesture.current = null;
    if (g?.on) {
      lastDrag.current = performance.now();
      if (drag) place(drag.near);
      setDrag(null);
    }
  };
  const onOrbClick = () => {
    if (performance.now() - lastDrag.current < 300) return;
    setOpenTimed(!open);
  };
  // Bàn phím: Shift + mũi tên đặt biểu tượng (lên: trên; trái: trái…). Lên khi đã ở giữa cạnh trên: góc trên trái.
  const onOrbKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!e.shiftKey || !KEY_POS[e.key]) return;
    e.preventDefault();
    place(e.key === 'ArrowUp' && pos === 'top' ? 'tl' : KEY_POS[e.key]!);
  };

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
  };

  if (!lib) return <NeedSchool title="Bài HTML" />;
  const cmds: { key: string; icon: IconName; label: string; on?: boolean; run: () => void }[] = info
    ? [
        { key: 'reload', icon: 'reset', label: 'Làm lại', run: () => setNonce((n) => n + 1) },
        { key: 'full', icon: 'fullscreen', label: 'Toàn màn hình', on: full, run: toggleFull },
        ...(info.isLink
          ? [
              {
                key: 'ext',
                icon: 'external' as IconName,
                label: 'Mở ở tab mới',
                run: () => window.open(info.url, '_blank', 'noopener,noreferrer'),
              },
            ]
          : []),
        { key: 'exit', icon: 'close', label: 'Thoát bài HTML', run: exit },
      ]
    : [];
  // Link YouTube: YouTube chặn khung cho trang xem thường (`watch?v=`), nên chiếu bản nhúng (0.12.175).
  const embed = info?.isLink ? youtubeEmbed(info.url) : null;
  const frameSrc = embed ?? info?.url;
  return (
    <div className="sl-play" data-testid="sl-play" ref={root}>
      {error && (
        <p className="acc-warn sl-play__msg" role="alert">
          Không mở được bài: {error}{' '}
          <button type="button" className="ui-btn ui-btn--line" onClick={exit}>
            Thoát
          </button>
        </p>
      )}
      {!info && !error && <p className="acc-muted sl-play__msg">Đang mở bài…</p>}
      {info && (
        <iframe
          key={nonce}
          className="sl-play__frame"
          title={info.title}
          src={frameSrc}
          // Nguồn link: trang ở gốc riêng của nó nên được giữ gốc đó (nhiều trang cần lưu trữ cục bộ); bài của
          // app thì không (gốc rỗng, SPEC §16c).
          sandbox={`allow-scripts allow-forms allow-popups allow-pointer-lock allow-modals${info.isLink ? ' allow-same-origin' : ''}`}
          referrerPolicy={
            embed ? 'strict-origin-when-cross-origin' : info.isLink ? 'no-referrer' : undefined
          }
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          data-testid="sl-frame"
        />
      )}
      {info && (
        <div
          className={`hc hc--${pos}${open ? ' is-open' : ''}${drag ? ' is-dragging' : ''}`}
          data-testid="hc"
          data-pos={pos}
        >
          <div
            className="hc__bar"
            role="toolbar"
            aria-label="Công cụ bài HTML"
            onPointerEnter={() => open && window.clearTimeout(idle.current)}
            onPointerLeave={() => open && arm()}
            onFocus={() => open && window.clearTimeout(idle.current)}
            onBlur={() => open && arm()}
          >
            <div className="hc__side hc__side--a">
              <span className="hc__name">{info.title}</span>
            </div>
            <button
              type="button"
              className="hc__orb"
              aria-expanded={open}
              aria-label="Công cụ bài HTML"
              title="Công cụ bài HTML (kéo để đổi chỗ, hoặc Shift + mũi tên)"
              data-testid="hc-orb"
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              onClick={onOrbClick}
              onKeyDown={onOrbKey}
            >
              <Icon name={open ? 'close' : 'tools'} size={20} />
            </button>
            <div className="hc__side hc__side--b">
              {cmds.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className="hc__btn"
                  aria-label={c.label}
                  title={c.label}
                  aria-pressed={c.on}
                  tabIndex={open ? 0 : -1}
                  data-testid={`hc-${c.key}`}
                  onClick={c.run}
                >
                  <Icon name={c.icon} />
                </button>
              ))}
            </div>
          </div>
          {drag && (
            <>
              {[...CAPSULE_POS, 'tr' as const].map((p) => {
                const [x, y] = p === 'tr' ? [drag.w - 30, 30] : snapPoint(p, drag.w, drag.h);
                return (
                  <span
                    key={p}
                    className={`hc__snap${p === 'tr' ? ' is-no' : ''}${drag.near === p ? ' is-near' : ''}`}
                    style={{ left: x, top: y }}
                    title={p === 'tr' ? 'Góc này thường có nút của bài' : undefined}
                  >
                    {p === 'tr' ? '×' : ''}
                  </span>
                );
              })}
              <span className="hc__ghost" style={{ left: drag.x, top: drag.y }}>
                <Icon name="tools" size={20} />
              </span>
            </>
          )}
          <span className="hc__live" role="status" aria-live="polite">
            {note}
          </span>
        </div>
      )}
    </div>
  );
}

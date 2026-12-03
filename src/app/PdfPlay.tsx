// Màn Dạy PDF (SPEC §11.7 "PDF"; `#/pf/<mục>`): toàn màn hình, nền tối theo token app, trang đứng yên. Không dựng
// course tạm (như HtmlPlay §16c). Bản phác chuẩn: docs/ban-phac/pdf-tuong-tac.html (màn Dạy).
import { goBack } from './navBack';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  activePages,
  emptyPdf,
  ensurePages,
  fillFontH,
  playEvents,
  SIZE_H,
  spreadOf,
  stepsOf,
  stepTotals,
  type PdfData,
  type PdfMedia,
  type PdfRegion,
} from '../core/pdfKit';
import { readingFileUrl, type LibApi } from '../core/serverLib';
import { LectureIcon } from '../lecture/icons';
import { PlayMark } from './PdfIcons';
import { PaintShape } from './PaintShape';
import { Icon } from '../ui/Icon';
import { toast } from '../ui/overlay';
import { libApi } from './ctx';
import { NeedSchool } from './KhoBai';
import { PageCanvas, usePageInfo, usePdf } from './pdfView';
import { PdfScript } from './PdfScript';
import type { ScriptAudio } from '../lecture/track';
import './account.css';
import './pdf.css';

const GAP = 24;
/** Cỡ chữ tối thiểu của ô Điền nhiều dòng. */
const MULTI_H = 36 / 848;

interface Loaded {
  title: string;
  url: string;
  data: PdfData;
}

export function PdfPlay({
  id,
  embedded,
  onExit,
}: {
  id: string;
  embedded?: boolean;
  onExit?: () => void;
}) {
  const lib = libApi();
  const [got, setGot] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!lib) return;
    let off = false;
    lib
      .pdf(id)
      .then((v) => !off && setGot({ title: v.title, url: v.pdf.url, data: v.data ?? emptyPdf() }))
      .catch((e: Error) => !off && setError(e.message));
    return () => {
      off = true;
    };
  }, [lib, id]);
  // Nền tối theo bộ token app ở chế độ tối (không mã màu cứng); trả lại chế độ cũ khi rời.
  useEffect(() => {
    const root = document.documentElement;
    const was = root.dataset.uiTheme;
    root.dataset.uiTheme = 'dark';
    return () => {
      if (was === undefined) delete root.dataset.uiTheme;
      else root.dataset.uiTheme = was;
    };
  }, []);
  if (!lib) return <NeedSchool title="Dạy PDF" />;
  if (error)
    return (
      <div className="pf-play pf-play--msg" role="alert">
        <p>{error}</p>
        {onExit ? (
          <button type="button" className="ui-btn ui-btn--line" onClick={onExit}>
            Thoát
          </button>
        ) : (
          <a href="#/kho">Về Thư viện</a>
        )}
      </div>
    );
  if (!got) return <div className="pf-play pf-play--msg">Đang mở…</div>;
  return <Stage lib={lib} id={id} got={got} embedded={embedded} onExit={onExit} />;
}

type Over = Record<string, boolean>;
interface Snap {
  pos: number;
  over: Over;
}

function Stage({
  id,
  got,
  embedded,
  onExit,
}: {
  lib: LibApi;
  id: string;
  got: Loaded;
  embedded?: boolean;
  onExit?: () => void;
}) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const { file, error } = usePdf(got.url);
  const data = useMemo(
    () => (file ? ensurePages(got.data, file.count) : got.data),
    [file, got.data],
  );
  const events = useMemo(() => playEvents(data), [data]);
  const totals = useMemo(() => stepTotals(data), [data]);
  const act = useMemo(() => activePages(data), [data]);

  const [pos, setPos] = useState(0);
  const [over, setOver] = useState<Over>({});
  const stack = useRef<Snap[]>([]);
  const [mode, setMode] = useState<'one' | 'two'>('one');
  const [zoom, setZoom] = useState<string | null>(null);
  const [clip, setClip] = useState(true);
  const [spot, setSpot] = useState(false);
  const [pen, setPen] = useState(false);
  const [end, setEnd] = useState(false);
  const [help, setHelp] = useState(false);

  const cur = events[Math.min(pos, events.length - 1)];
  const pi = cur?.pi ?? 0;
  const shownPages = mode === 'two' && !zoom ? spreadOf(data, pi) : [pi];
  const page = data.pages[pi];

  /** Bước đã hiện theo tiến trình của từng trang. */
  const reached = useMemo(() => {
    const m = new Map<number, number>();
    for (let i = 0; i <= pos && i < events.length; i++) {
      const e = events[i]!;
      if (e.step > 0) m.set(e.pi, Math.max(m.get(e.pi) ?? 0, e.step));
    }
    return m;
  }, [events, pos]);
  const isShown = (p: number, r: PdfRegion) => over[r.id] ?? (reached.get(p) ?? 0) >= r.step;

  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ W: 960, H: 540 });
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }));
    ro.observe(el);
    setSize({ W: el.clientWidth, H: el.clientHeight });
    return () => ro.disconnect();
  }, [file]);

  const info0 = usePageInfo(file, page?.n ?? null);
  const ar = info0 ? info0.w / info0.h : 600 / 848;
  const cols = shownPages.length;
  const { W, H } = size;
  const pw = Math.max(100, Math.min((W * 0.96 - GAP * (cols - 1)) / cols, H * 0.96 * ar));
  const ph = pw / ar;
  const cw = pw * cols + GAP * (cols - 1);
  const view = zoom ? page?.views.find((v) => v.id === zoom) : undefined;
  const k = view ? Math.min((W * 0.96) / (view.w * pw), (H * 0.96) / (view.h * ph)) : 1;
  const boost = view ? Math.min(4, Math.max(1, Math.ceil(k * 2) / 2)) : 1;
  const world: CSSProperties = view
    ? {
        transform: `translate(${W / 2 - (view.x + view.w / 2) * pw * k}px, ${H / 2 - (view.y + view.h / 2) * ph * k}px) scale(${k})`,
        clipPath: clip
          ? `inset(${view.y * ph}px ${cw - (view.x + view.w) * pw}px ${ph - (view.y + view.h) * ph}px ${view.x * pw}px)`
          : undefined,
      }
    : { transform: `translate(${(W - cw) / 2}px, ${(H - ph) / 2}px) scale(1)` };

  /* ---- điều khiển ---- */
  const snap = useCallback(() => {
    stack.current.push({ pos, over });
    if (stack.current.length > 200) stack.current.shift();
  }, [pos, over]);
  const eventAllShown = (i: number) => {
    const e = events[i];
    if (!e || e.step === 0) return false;
    const rs = stepsOf(data.pages[e.pi]!)[e.step - 1] ?? [];
    return rs.length > 0 && rs.every((r) => over[r.id] === true);
  };
  const stops = useRef(new Set<() => void>());
  const stopMedia = useCallback(() => stops.current.forEach((f) => f()), []);
  const reg = useCallback((f: () => void) => {
    const set = stops.current;
    set.add(f);
    return () => void set.delete(f);
  }, []);
  const goTo = useCallback(
    (npos: number, keepOver = false) => {
      const n = Math.max(0, Math.min(events.length - 1, npos));
      const newPi = events[n]?.pi;
      if (newPi !== pi) stopMedia();
      setPos(n);
      setEnd(false);
      if (!keepOver) setOver({});
    },
    [events, pi, stopMedia],
  );
  const next = useCallback(() => {
    if (pos >= events.length - 1) return setEnd(true);
    snap();
    let n = pos + 1;
    while (n < events.length - 1 && eventAllShown(n)) n++;
    const ev = events[n]!;
    // Đang phóng: ở lại nếu đáp án kế nằm trong vùng, không thì về toàn trang.
    if (zoom) {
      const rs =
        ev.pi === pi && ev.step > 0 ? (stepsOf(data.pages[ev.pi]!)[ev.step - 1] ?? []) : [];
      const v = page?.views.find((x) => x.id === zoom);
      const inside =
        !!v &&
        rs.length > 0 &&
        rs.every(
          (r) =>
            r.x + r.w / 2 >= v.x &&
            r.x + r.w / 2 <= v.x + v.w &&
            r.y + r.h / 2 >= v.y &&
            r.y + r.h / 2 <= v.y + v.h,
        );
      if (!inside) setZoom(null);
    }
    goTo(n, ev.pi === pi);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, events, zoom, pi, page, over, snap, goTo]);
  const back = useCallback(() => {
    const s = stack.current.pop();
    if (s) {
      setPos(s.pos);
      setOver(s.over);
      setEnd(false);
      if (events[s.pos]?.pi !== pi) {
        stopMedia();
        setZoom(null);
      }
      return;
    }
    if (pos > 0) {
      setZoom(null);
      goTo(pos - 1);
    }
  }, [events, pi, pos, goTo, stopMedia]);
  const pageStart = (p: number) => events.findIndex((e) => e.pi === p && e.step === 0);
  const jumpPage = useCallback(
    (to: number) => {
      const p = act[Math.max(0, Math.min(act.length - 1, to))];
      if (p === undefined) return;
      snap();
      setZoom(null);
      goTo(pageStart(p));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [act, events, snap, goTo],
  );
  const posInAct = Math.max(0, act.indexOf(pi));
  const reveal = (all: boolean) => {
    snap();
    const o: Over = { ...over };
    for (const p of shownPages) for (const r of data.pages[p]?.regions ?? []) o[r.id] = all;
    setOver(o);
  };
  const toggleOne = (p: number, r: PdfRegion) => {
    snap();
    setOver({ ...over, [r.id]: !isShown(p, r) });
  };
  const leave = useCallback(() => {
    if (onExit) return onExit();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    goBack('#/kho');
  }, [onExit]);

  // Phím tắt.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input,textarea,select,[contenteditable]')) return;
      const k = e.key;
      const low = k.toLowerCase();
      if (k === ' ' || k === 'ArrowRight' || k === 'PageDown') {
        if (e.ctrlKey && k === 'ArrowRight') jumpPage(posInAct + 1);
        else next();
      } else if (k === 'Backspace' || k === 'ArrowLeft' || k === 'PageUp') {
        if (e.ctrlKey && k === 'ArrowLeft') jumpPage(posInAct - 1);
        else back();
      } else if (k === 'Home' && e.shiftKey) {
        stack.current = [];
        setZoom(null);
        goTo(0);
      } else if (k === ',') jumpPage(posInAct - 1);
      else if (k === '.') jumpPage(posInAct + 1);
      else if (/^[1-9]$/.test(k) && !e.ctrlKey && !e.metaKey) jumpPage(Number(k) - 1);
      else if (low === 'g' || k === '0') setZoom(null);
      else if (low === 'a' && !e.ctrlKey && !e.metaKey) reveal(!e.shiftKey);
      else if (low === 'd' && !e.ctrlKey && !e.metaKey)
        setMode((m) => (m === 'one' ? 'two' : 'one'));
      else if (low === 'p' && !e.ctrlKey && !e.metaKey) setPen((v) => !v);
      else if (low === 'x' && !e.ctrlKey && !e.metaKey) clearPen.current();
      else if (k === 'Escape') {
        if (pen) setPen(false);
        else if (zoom) setZoom(null);
        else leave();
      } else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /* ---- bút tạm ---- */
  const penRef = useRef<HTMLCanvasElement>(null);
  const clearPen = useRef(() => {
    const c = penRef.current;
    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
  });
  useEffect(() => clearPen.current(), [pos, zoom, over]);
  useEffect(() => {
    const c = penRef.current;
    if (!c) return;
    c.width = W;
    c.height = H;
  }, [W, H]);
  const drawing = useRef<{ x: number; y: number } | null>(null);
  const penDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    drawing.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const penMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drawing.current;
    if (!d) return;
    const r = e.currentTarget.getBoundingClientRect();
    const ctx = e.currentTarget.getContext('2d')!;
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    ctx.strokeStyle =
      getComputedStyle(document.documentElement).getPropertyValue('--ui-danger').trim() || 'red';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    drawing.current = { x, y };
  };

  /* ---- đếm ---- */
  const stepNo = events.slice(0, pos + 1).filter((e) => e.step > 0).length;
  const pageText = (() => {
    const at = shownPages.map((p) => act.indexOf(p) + 1).filter((n) => n > 0);
    if (!at.length) return `Trang ${page?.n ?? 1}`;
    return at.length > 1
      ? `Trang ${at[0]}–${at[at.length - 1]}/${act.length}`
      : `Trang ${at[0]}/${act.length}`;
  })();

  if (error)
    return (
      <div className="pf-play pf-play--msg" role="alert">
        <p>{error}</p>
        <button type="button" className="ui-btn ui-btn--line" onClick={leave}>
          Về
        </button>
      </div>
    );
  if (!file) return <div className="pf-play pf-play--msg">Đang mở phiếu…</div>;
  if (!events.length)
    return (
      <div className="pf-play pf-play--msg">
        <p>Phiếu chưa có trang nào để dạy.</p>
        <button type="button" className="ui-btn ui-btn--line" onClick={leave}>
          Về
        </button>
      </div>
    );

  // Chỗ đang nói: khung bao các ô của bước vừa hiện.
  const talk = (() => {
    if (!spot || !cur || cur.step === 0) return null;
    const rs = stepsOf(data.pages[cur.pi]!)[cur.step - 1] ?? [];
    if (!rs.length) return null;
    const x0 = Math.min(...rs.map((r) => r.x));
    const y0 = Math.min(...rs.map((r) => r.y));
    const x1 = Math.max(...rs.map((r) => r.x + r.w));
    const y1 = Math.max(...rs.map((r) => r.y + r.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, pi: cur.pi };
  })();

  return (
    <div
      ref={setHost}
      className="pf-play"
      data-testid="pdf-play"
      data-embedded={embedded ? '1' : undefined}
    >
      <div ref={stage} className="pf-play__stage" data-testid="pdf-stage">
        <div
          className="pf-world"
          style={{ width: cw, height: ph, ...world }}
          data-testid="pdf-world"
        >
          {shownPages.map((p, c) => {
            const pg = data.pages[p]!;
            return (
              <div
                key={`${p}`}
                className="pf-page"
                data-page={p}
                style={{ left: c * (pw + GAP), width: pw, height: ph }}
              >
                <PageCanvas
                  file={file}
                  n={pg.n}
                  width={pw}
                  boost={boost}
                  className="pf-page__canvas"
                />
                {pg.regions.map((r) => (
                  <RegionView
                    key={r.id}
                    r={r}
                    shown={isShown(p, r)}
                    pw={pw}
                    ph={ph}
                    onClick={() => toggleOne(p, r)}
                  />
                ))}
                {pg.media.map((m) => (
                  <MediaMark
                    key={m.id}
                    m={m}
                    id={id}
                    u={pw / 600}
                    host={host}
                    stop={stopMedia}
                    reg={reg}
                  />
                ))}
                {!zoom &&
                  pg.views.map((v, i) => (
                    <button
                      key={v.id}
                      type="button"
                      className="pf-zoom-chip"
                      style={{ left: `${(v.x + v.w) * 100}%`, top: `${v.y * 100}%` }}
                      title={`Phóng vùng nhìn ${i + 1}`}
                      aria-label={`Phóng vùng nhìn ${i + 1}`}
                      onClick={() => {
                        snap();
                        goTo(pageStart(p), true);
                        setZoom(v.id);
                      }}
                    >
                      <Icon name="fullscreen" />
                      Phóng
                    </button>
                  ))}
                {talk && talk.pi === p && (
                  <div
                    className="pf-talk"
                    style={{
                      left: `${talk.x * 100}%`,
                      top: `${talk.y * 100}%`,
                      width: `${talk.w * 100}%`,
                      height: `${talk.h * 100}%`,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
        {zoom && view && (
          <button
            type="button"
            className="pf-zoom-x"
            style={{
              left: W / 2 + (view.w * pw * k) / 2 - 36,
              top: H / 2 - (view.h * ph * k) / 2 + 8,
            }}
            aria-label="Về toàn trang"
            title="Về toàn trang (Esc)"
            onClick={() => setZoom(null)}
          >
            <Icon name="close" />
          </button>
        )}
        <canvas
          ref={penRef}
          className={pen ? 'pf-pen pf-pen--on' : 'pf-pen'}
          onPointerDown={penDown}
          onPointerMove={penMove}
          onPointerUp={() => (drawing.current = null)}
          data-testid="pdf-pen"
        />
        {end && (
          <p className="pf-end" role="status">
            Hết phiếu · Backspace để lùi, Shift+Home để dạy lại
          </p>
        )}
      </div>
      <div className="pf-bar" data-testid="pdf-bar">
        <span className="pf-bar__title" title={got.title}>
          {got.title}
        </span>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={back}
          aria-label="Lùi (Backspace)"
        >
          <Icon name="chevronLeft" />
        </button>
        <span className="pf-bar__count" data-testid="pdf-count">
          Bước {stepNo} / {totals.total}
        </span>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={next}
          aria-label="Tiếp (Space)"
        >
          <Icon name="chevronRight" />
        </button>
        <span className="pf-bar__count" data-testid="pdf-pages">
          {pageText}
          {zoom ? ' · Đang phóng' : ' · Toàn trang'}
        </span>
        <span className="pf-bar__sep" />
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          data-testid="pdf-mode"
          aria-pressed={mode === 'two'}
          onClick={() => setMode((m) => (m === 'one' ? 'two' : 'one'))}
          title="Trang đơn / Trang đôi (D)"
        >
          {mode === 'one' ? 'Trang đơn' : 'Trang đôi'}
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={() => setZoom(null)}
          disabled={!zoom}
          title="Toàn trang (G, 0)"
        >
          Toàn trang
        </button>
        <label className="pf-bar__chk" title="Chỉ chiếu nội dung của vùng nhìn khi phóng">
          <input type="checkbox" checked={clip} onChange={(e) => setClip(e.target.checked)} />
          Chỉ chiếu vùng nhìn
        </label>
        <label className="pf-bar__chk" title="Làm nổi chỗ đang nói">
          <input type="checkbox" checked={spot} onChange={(e) => setSpot(e.target.checked)} />
          Làm nổi chỗ đang nói
        </label>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          aria-pressed={pen}
          onClick={() => setPen((v) => !v)}
          title="Bút tạm (P)"
        >
          Bút
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={() => clearPen.current()}
          title="Xóa nét (X)"
        >
          Xóa nét
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={() => reveal(true)}
          title="Hiện hết (A)"
        >
          Hiện hết
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={() => reveal(false)}
          title="Ẩn hết (Shift+A)"
        >
          Ẩn hết
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          onClick={() => setHelp((v) => !v)}
          aria-pressed={help}
        >
          Phím
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          onClick={leave}
          title="Thoát (Esc)"
        >
          Thoát
        </button>
      </div>
      {help && (
        <div className="pf-help" role="dialog" aria-label="Phím tắt">
          <p>
            <b>Space / → / PageDown</b> hiện bước · <b>Backspace / ← / PageUp</b> lùi · <b>, .</b>{' '}
            hoặc <b>Ctrl+←→</b> đổi trang · <b>1–9</b> tới trang · <b>G, 0</b> toàn trang · <b>A</b>{' '}
            hiện hết · <b>Shift+A</b> ẩn hết · <b>Shift+Home</b> về đầu · <b>D</b> trang đơn / đôi ·{' '}
            <b>P</b> bút · <b>X</b> xóa nét · <b>Esc</b> thoát từng tầng. Bấm đáp án để hiện / ẩn.
          </p>
        </div>
      )}
    </div>
  );
}

/** Một ô đáp án trên trang (không nền khi dạy). */
function RegionView({
  r,
  shown,
  pw,
  ph,
  onClick,
}: {
  r: PdfRegion;
  shown: boolean;
  pw: number;
  ph: number;
  onClick: () => void;
}) {
  const box: CSSProperties = {
    left: `${r.x * 100}%`,
    top: `${r.y * 100}%`,
    width: `${r.w * 100}%`,
    height: `${r.h * 100}%`,
  };
  if (r.kind === 'cover') {
    return (
      <button
        type="button"
        className={shown ? 'pf-cover pf-cover--open' : 'pf-cover'}
        style={box}
        aria-label={r.label ? `Che: ${r.label}` : 'Vùng che'}
        data-testid="pdf-cover"
        data-open={shown ? '1' : '0'}
        onClick={onClick}
      />
    );
  }
  const cls = `pf-r pf-r--${r.kind}${shown ? ' pf-r--on' : ''}`;
  if (r.kind === 'fill') {
    const multi = r.h >= MULTI_H;
    const fs = (multi ? fillFontH({ ...r, h: SIZE_H.M }) : fillFontH(r)) * ph;
    return (
      <div
        className={`${cls}${multi ? ' pf-r--multi' : ''}`}
        style={{ ...box, fontSize: fs }}
        onClick={onClick}
        data-testid="pdf-fill"
        data-shown={shown ? '1' : '0'}
      >
        {r.text}
      </div>
    );
  }
  if (r.kind === 'ring') {
    const bad = r.ok === false;
    return (
      <div
        className={`${cls} pf-ring${r.shape ? ` pf-ring--${r.shape}` : ''}${bad ? ' pf-r--bad' : ''}`}
        style={{ ...box, fontSize: r.h * ph * 0.9 }}
        onClick={onClick}
        data-testid="pdf-ring"
        data-shown={shown ? '1' : '0'}
      >
        {r.shape === 'tick' ? (bad ? '✗' : '✓') : null}
      </div>
    );
  }
  if (r.kind === 'paint') {
    return (
      <div
        className={cls}
        style={box}
        onClick={onClick}
        data-testid="pdf-paint"
        data-shown={shown ? '1' : '0'}
      >
        <PaintShape r={r} />
      </div>
    );
  }
  // link: đường chéo trong khung
  const up = r.d === 'up';
  let a = { x: 0, y: up ? r.h * ph : 0 };
  let b = { x: r.w * pw, y: up ? 0 : r.h * ph };
  if (r.fl) [a, b] = [b, a];
  return (
    <svg
      className={`${cls}${r.ok === false ? ' pf-r--bad' : ''}`}
      style={box}
      viewBox={`0 0 ${r.w * pw} ${r.h * ph}`}
      preserveAspectRatio="none"
      onClick={onClick}
      data-testid="pdf-link"
      data-shown={shown ? '1' : '0'}
    >
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="pf-link__line" />
    </svg>
  );
}

/** Ô media trên trang: Audio / Video là nút tròn như nút Audio của app; Ảnh là khung bấm để phóng to. */
function MediaMark({
  m,
  id,
  u,
  host,
  stop,
  reg,
}: {
  m: PdfMedia;
  id: string;
  /** Tỉ lệ cỡ trang so với 600 px của bản phác (nút 44 px theo tỉ lệ này). */
  u: number;
  /** Nút gốc của màn Dạy: hộp nổi vẽ vào đây (không vẽ trong thế giới đang co giãn, nếu không lệch khung). */
  host: HTMLElement | null;
  stop: () => void;
  reg: (f: () => void) => () => void;
}) {
  const url = m.file ? readingFileUrl(id, m.file.hash) : null;
  const au = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [script, setScript] = useState(false);
  const [open, setOpen] = useState(false);
  const closeAll = useCallback(() => {
    au.current?.pause();
    setPlaying(false);
    setPaused(false);
    setOpen(false);
    setScript(false);
  }, []);
  // Mỗi MediaMark đăng ký việc dừng khi đổi trang (hủy khi gỡ).
  useEffect(() => reg(closeAll), [reg, closeAll]);
  useEffect(() => {
    const a = au.current;
    return () => a?.pause();
  }, []);
  /** Điều khiển cho khung Script (cùng giao diện khung Script của app). */
  const scriptAudio = useMemo<ScriptAudio>(() => {
    const running = () => {
      const a = au.current;
      return !!a && !a.ended && !(a.paused && a.currentTime === 0);
    };
    /** Phát; chỉ dừng media khác khi âm này chưa chạy (không thì tự đóng cả khung Script). */
    const go = (fresh: boolean) => {
      const a = au.current;
      if (!a) return;
      if (fresh) stop();
      void a.play().catch(() => toast('Không phát được audio.', 'error'));
      setPlaying(true);
      setPaused(false);
    };
    return {
      state: () => {
        const a = au.current;
        if (!a || a.ended || (a.paused && a.currentTime === 0)) return null;
        return {
          paused: a.paused,
          t: a.currentTime,
          d: Number.isFinite(a.duration) ? a.duration : 0,
        };
      },
      play: () => {
        const a = au.current;
        if (a?.paused && a.currentTime > 0) {
          void a.play();
          setPaused(false);
        } else go(true);
      },
      pause: () => {
        au.current?.pause();
        setPaused(true);
      },
      stop: () => {
        const a = au.current;
        if (!a) return;
        a.pause();
        a.currentTime = 0;
        setPlaying(false);
        setPaused(false);
      },
      reset: () => {
        const fresh = !running();
        if (au.current) au.current.currentTime = 0;
        go(fresh);
      },
      seek: (frac) => {
        const a = au.current;
        if (a && a.duration > 0) a.currentTime = frac * a.duration;
      },
      jump: (sec) => {
        const fresh = !running();
        if (au.current) au.current.currentTime = sec;
        go(fresh);
      },
    };
  }, [stop]);
  const box: CSSProperties = {
    left: `${m.x * 100}%`,
    top: `${m.y * 100}%`,
    width: `${m.w * 100}%`,
    height: `${m.h * 100}%`,
  };
  if (!url) return null;
  const nest = (el: ReactNode) => (host ? createPortal(el, host) : el);
  if (m.kind === 'image')
    return (
      <>
        <button
          type="button"
          className="pf-hot"
          style={box}
          aria-label="Phóng to ảnh"
          data-testid="pdf-image"
          onClick={() => setOpen(true)}
        >
          <span className="pf-hot__z" aria-hidden="true">
            <Icon name="fullscreen" />
          </span>
        </button>
        {open &&
          nest(
            <div
              className="pf-modal"
              role="dialog"
              aria-label="Ảnh"
              data-testid="pdf-image-box"
              onClick={() => setOpen(false)}
            >
              <img src={url} alt="" />
              <button
                type="button"
                className="pf-modal__x"
                aria-label="Đóng"
                onClick={() => setOpen(false)}
              >
                <Icon name="close" />
              </button>
            </div>,
          )}
      </>
    );
  const at = {
    left: `${(m.x + m.w / 2) * 100}%`,
    top: `${(m.y + m.h / 2) * 100}%`,
    '--u': u,
  } as CSSProperties;
  if (m.kind === 'audio') {
    const frac = dur > 0 ? Math.min(1, t / dur) : 0;
    const toggle = () => {
      const a = au.current;
      if (!a) return;
      if (playing) {
        a.pause();
        a.currentTime = 0;
        setPlaying(false);
        setPaused(false);
      } else {
        stop();
        void a.play().catch(() => toast('Không phát được audio.', 'error'));
        setPlaying(true);
        setPaused(false);
      }
    };
    return (
      <>
        <span
          className={`pf-mb pf-mb--audio${m.x > 0.55 ? ' pf-mb--left' : ''}`}
          style={at}
          data-playing={playing ? '1' : undefined}
        >
          <button
            type="button"
            className="pf-mb__btn"
            data-testid="pdf-audio"
            aria-label={playing ? 'Dừng âm' : 'Nghe'}
            aria-pressed={playing}
            onClick={toggle}
          >
            <LectureIcon name={playing ? 'stop' : 'volume'} />
          </button>
          {playing && (
            <span className="pf-mb__ctl" data-testid="pdf-audio-bar">
              {dur > 0 && (
                <input
                  type="range"
                  className="pf-mb__range"
                  aria-label="Vị trí phát"
                  min={0}
                  max={1000}
                  value={Math.round(frac * 1000)}
                  onChange={(e) => {
                    if (au.current) au.current.currentTime = (Number(e.target.value) / 1000) * dur;
                  }}
                />
              )}
              <button
                type="button"
                className="pf-mb__again"
                data-testid="pdf-audio-pause"
                aria-label={paused ? 'Phát tiếp' : 'Tạm dừng'}
                title={paused ? 'Phát tiếp' : 'Tạm dừng'}
                aria-pressed={paused}
                onClick={() => {
                  const a = au.current;
                  if (!a) return;
                  if (a.paused) void a.play();
                  else a.pause();
                  setPaused(a.paused);
                }}
              >
                <LectureIcon name={paused ? 'play' : 'pause'} />
              </button>
              <button
                type="button"
                className="pf-mb__again"
                aria-label="Nghe lại từ đầu"
                title="Nghe lại từ đầu"
                onClick={() => {
                  const a = au.current;
                  if (!a) return;
                  a.currentTime = 0;
                  void a.play();
                  setPaused(false);
                }}
              >
                <LectureIcon name="replay" />
              </button>
              {m.script && m.script.lines.length > 0 && (
                <button
                  type="button"
                  className="pf-mb__again"
                  data-testid="pdf-audio-script"
                  aria-label="Script"
                  title="Script"
                  onClick={() => setScript((v) => !v)}
                >
                  <LectureIcon name="script" />
                </button>
              )}
            </span>
          )}
        </span>
        <audio
          ref={au}
          src={url}
          preload="metadata"
          onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
          onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
          onEnded={() => {
            setPlaying(false);
            setPaused(false);
          }}
        />
        {script &&
          m.script &&
          nest(
            <PdfScript
              script={m.script}
              audio={scriptAudio}
              host={host}
              onClose={() => setScript(false)}
            />,
          )}
      </>
    );
  }
  return (
    <>
      <span className="pf-mb pf-mb--video" style={at}>
        <button
          type="button"
          className="pf-mb__btn pf-mb__btn--video"
          data-testid="pdf-video"
          aria-label="Xem video"
          onClick={() => {
            stop();
            setOpen(true);
          }}
        >
          <PlayMark />
        </button>
      </span>
      {open &&
        nest(
          <div className="pf-float" role="dialog" aria-label="Video" data-testid="pdf-video-box">
            <video src={url} autoPlay controls playsInline />
            <button
              type="button"
              className="pf-modal__x"
              aria-label="Đóng video"
              onClick={() => setOpen(false)}
            >
              <Icon name="close" />
            </button>
          </div>,
        )}
    </>
  );
}

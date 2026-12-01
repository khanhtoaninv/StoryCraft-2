// Màn sửa phần tương tác của PDF (SPEC §11.7 "PDF"; `#/thu-vien/<mục>/phieu`). Bố cục theo bản phác
// docs/ban-phac/pdf-tuong-tac.html: đầu màn (Hoàn tác, Làm lại, Dạy ▶, Lưu), khối canvas trang với 8 công cụ,
// panel bốn nhóm. Mọi thay đổi đi qua `change` để Hoàn tác / Làm lại lấy lại được.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  boundsOf,
  clampRect,
  contains,
  emptyFills,
  emptyPdf,
  ensurePages,
  findBlanks,
  intersects,
  lineAt,
  mergeSteps,
  newId,
  normSteps,
  overlapsExisting,
  pasteAnswers,
  pickIn,
  resizeTo,
  sizeOf,
  SIZE_H,
  snapRect,
  snapCorner,
  splitSteps,
  textBlocks,
  wordAt,
  PAINT_COLORS,
  MAX_PAINT_PTS,
  type PdfData,
  type PdfMedia,
  type PdfPage,
  type PdfRegion,
  type PdfView,
  type Rect,
  type SizeKey,
  type TextBit,
} from '../core/pdfKit';
import { Offline, StaleItem, type LibApi } from '../core/serverLib';
import { LectureIcon } from '../lecture/icons';
import { PlayMark, VideoMark } from './PdfIcons';
import { PaintShape, thin } from './PaintShape';
import { Icon } from '../ui/Icon';
import { confirmDialog, toast } from '../ui/overlay';
import { Shell } from './AccountShell';
import { go } from './accountRoutes';
import { useAccount } from './accountState';
import { libApi } from './ctx';
import { record, redo, startHistory, undo, type History } from './editHistory';
import { NeedSchool } from './KhoBai';
import { dropKept, readKept, writeKept } from './keepLocal';
import {
  findItem,
  itemsOf,
  mapItem,
  TOOLS,
  type EditCtx,
  type Item,
  type Tab,
  type Tool,
} from './pdfEditCtx';
import { PdfPanel } from './PdfPanel';
import { PageCanvas, usePageInfo, usePdf } from './pdfView';
import './account.css';
import './pdf.css';

// Icon công cụ theo bản phác (lưới 20 × 20, nét 1,5).
const TOOL_ICON: Record<string, string> = {
  select: '<path d="M5 3l12 7-5 1.5L9.5 17z"/>',
  fill: '<path d="M4 17h12M6 13l7-9 3 2.5-7 9H6z"/>',
  ring: '<ellipse cx="10" cy="10" rx="7" ry="5"/>',
  cover: '<rect x="3" y="5" width="14" height="10" rx="1.5"/><path d="M6 15l6-10M10 15l6-10"/>',
  link: '<circle cx="4.5" cy="5" r="1.6"/><circle cx="15.5" cy="15" r="1.6"/><path d="M6 6l8 8"/>',
  paint: '<path d="M10 3c3 4 5 6 5 9a5 5 0 01-10 0c0-3 2-5 5-9z"/>',
  view: '<path d="M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4"/>',
  image:
    '<rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7.5" cy="8.5" r="1.3"/><path d="M4 15l4-4 3 3 2-2 3 3"/>',
  find: '<circle cx="9" cy="9" r="5"/><path d="M13 13l4 4"/>',
  paste: '<rect x="5" y="4" width="10" height="13" rx="2"/><path d="M8 4V3h4v1M8 9h4M8 12h4"/>',
};
function ToolIcon({ id }: { id: string }) {
  return (
    <svg
      className="pe-ticon"
      viewBox="0 0 20 20"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: TOOL_ICON[id] ?? '' }}
    />
  );
}

const SIZE_KEY = 'sc-pdf-size';
const SHAPE_KEY = 'sc-pdf-shape';
const MULTI_H = 36 / 848;
const loadSize = (): SizeKey => {
  try {
    const s = localStorage.getItem(SIZE_KEY);
    if (s === 'S' || s === 'M' || s === 'L') return s;
  } catch {
    /* không có bộ nhớ */
  }
  return 'S';
};
const loadShape = (): '' | 'tick' | 'under' => {
  try {
    const s = localStorage.getItem(SHAPE_KEY);
    if (s === 'tick' || s === 'under') return s;
  } catch {
    /* không có bộ nhớ */
  }
  return '';
};

/** Bộ nhớ chép của Ctrl+C / V (giữ khi đổi trang). */
let clip: { regions: PdfRegion[]; media: PdfMedia[] } = { regions: [], media: [] };

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;

interface Loaded {
  title: string;
  url: string;
  data: PdfData;
  canEdit: boolean;
  reason: string | null;
  editRev: number;
  /** Phần giữ trên máy chưa gửi được, cùng phiên bản với máy chủ: mở tiếp từ đó. */
  local?: PdfData;
}

/** Hỏi khi bản trên máy chủ đã đổi mà ở đây còn phần chưa lưu (SPEC §11.8). */
async function askStale(): Promise<'copy' | 'reload' | null> {
  const r = await confirmDialog({
    title: 'Bản đã đổi ở nơi khác',
    body: 'Phiếu này vừa được sửa ở nơi khác. "Tải bản mới" bỏ phần chưa lưu ở đây; "Lưu thành bản sao" giữ phần đó thành một mục mới.',
    confirmLabel: 'Lưu thành bản sao',
    extraLabel: 'Tải bản mới',
    extraDanger: true,
    cancelLabel: 'Để sau',
  });
  return !r.ok ? null : r.extra ? 'reload' : 'copy';
}

/** Phần chưa lưu thành một mục mới (bản sao của mục, rồi ghi phần đó), mở luôn mục mới. */
async function saveCopy(lib: LibApi, id: string, data: PdfData) {
  const made = await lib.copyItem(id);
  await lib.savePdf(made.id, data);
  toast('Đã lưu thành bản sao.');
  go(`#/thu-vien/${encodeURIComponent(made.id)}/phieu`);
}

export function PdfEdit({ id }: { id: string }) {
  const lib = libApi();
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const [got, setGot] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Đổi sau mỗi lần "Tải bản mới": đọc lại và dựng lại màn. */
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!lib) return;
    let off = false;
    void (async () => {
      try {
        const v = await lib.pdf(id);
        if (off) return;
        const data = v.data ?? emptyPdf();
        let local: PdfData | undefined;
        const kept = v.canEdit ? readKept<PdfData>(user, id) : null;
        if (kept && save$(kept.data) !== save$(data)) {
          if (kept.editRev === v.editRev) local = kept.data;
          else {
            const choice = await askStale();
            if (off) return;
            if (choice === null) return go(`#/thu-vien/${encodeURIComponent(id)}`);
            if (choice === 'copy') await saveCopy(lib, id, kept.data);
            dropKept(user, id);
            if (choice === 'copy') return;
          }
        }
        setGot({
          title: v.title,
          url: v.pdf.url,
          data,
          local,
          canEdit: v.canEdit,
          reason: v.editReason,
          editRev: v.editRev,
        });
      } catch (e) {
        if (!off) setError((e as Error).message);
      }
    })();
    return () => {
      off = true;
    };
  }, [lib, id, user, round]);
  const reload = () => {
    setGot(null);
    setRound((n) => n + 1);
  };
  const { file, error: fileError } = usePdf(got?.url ?? null);
  if (!lib) return <NeedSchool title="Sửa phiếu PDF" />;
  const msg = error ?? fileError;
  if (msg)
    return (
      <Shell title="Sửa phiếu PDF">
        <p className="acc-warn" role="alert">
          {msg}
        </p>
        <a href="#/kho">Về Thư viện</a>
      </Shell>
    );
  if (!got || !file)
    return (
      <Shell title="Sửa phiếu PDF">
        <p className="acc-muted">Đang mở phiếu…</p>
      </Shell>
    );
  if (!got.canEdit)
    return (
      <Shell title={`Sửa: ${got.title}`}>
        <p className="acc-warn" role="alert" data-testid="pdf-locked">
          {got.reason ?? 'Bạn chưa sửa được phiếu này.'}
        </p>
        <a href={`#/thu-vien/${encodeURIComponent(id)}`}>Về mục</a>
      </Shell>
    );
  return (
    <Editor
      key={`${id}:${round}`}
      lib={lib}
      id={id}
      user={user}
      got={got}
      file={file}
      reload={reload}
    />
  );
}

type Drag =
  | {
      t: 'move';
      ids: string[];
      start: { x: number; y: number };
      orig: Map<string, Rect>;
      /** Shift + bấm ô đã chọn: bỏ chọn khi thả nếu chưa kéo. */
      tog?: string;
      moved?: boolean;
    }
  | { t: 'resize'; orig: Map<string, Rect>; box: Rect; start: { x: number; y: number } }
  | { t: 'marq'; start: { x: number; y: number } }
  | { t: 'draw'; start: { x: number; y: number } };

const save$ = (d: PdfData) => JSON.stringify(d);

function Editor({
  lib,
  id,
  user,
  got,
  file,
  reload,
}: {
  lib: LibApi;
  id: string;
  user: string;
  got: Loaded;
  file: NonNullable<ReturnType<typeof usePdf>['file']>;
  reload: () => void;
}) {
  const initial = useMemo(() => ensurePages(got.data, file.count), [got.data, file.count]);
  const [hist, setHist] = useState<History<PdfData>>(() =>
    startHistory(got.local ? ensurePages(got.local, file.count) : initial),
  );
  const [savedStr, setSavedStr] = useState(() => save$(initial));
  const data = hist.present;
  const dirty = save$(data) !== savedStr;
  /** Bản đã thử lưu mà lỗi: không tự thử lại cho tới khi dữ liệu đổi, có mạng lại hoặc bấm "Thử lại". */
  const [failedStr, setFailedStr] = useState('');
  /** Vì sao lần lưu gần nhất không xong. */
  const [trouble, setTrouble] = useState<'' | 'offline' | 'failed' | 'stale'>('');
  const [pi, setPiRaw] = useState(0);
  const [twin, setTwin] = useState(false);
  const [mediaOpen, setMediaOpen] = useState(false);
  const [tool, setTool] = useState<Tool>('select');
  const [sel, setSel] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>('ans');
  const [editing, setEditing] = useState<string | null>(null);
  const [size, setSizeState] = useState<SizeKey>(loadSize);
  const [shape, setShapeState] = useState<'' | 'tick' | 'under'>(loadShape);
  const [color, setColor] = useState<string>(PAINT_COLORS[0]);
  const [form, setForm] = useState<'rect' | 'ellipse' | 'free'>('rect');
  /** Đang kéo mục tới trang còn lại (chế độ hai trang): trang đó sáng viền báo sẽ thả vào. */
  const [dropAlt, setDropAlt] = useState(false);
  const free = useRef<{ x: number; y: number }[]>([]);
  const [freeLine, setFreeLine] = useState<{ x: number; y: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [bits, setBits] = useState<TextBit[]>([]);
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] });
  const [marq, setMarq] = useState<Rect | null>(null);
  const [preview, setPreview] = useState<Rect | null>(null);
  const [linkPreview, setLinkPreview] = useState<{
    a: { x: number; y: number };
    b: { x: number; y: number };
  } | null>(null);
  const drag = useRef<Drag | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ W: 640, H: 700 });

  const page = useMemo<PdfPage>(
    () =>
      data.pages[Math.min(pi, data.pages.length - 1)] ?? {
        n: 1,
        views: [],
        regions: [],
        media: [],
      },
    [data.pages, pi],
  );
  const safePi = Math.min(pi, Math.max(0, data.pages.length - 1));
  const info = usePageInfo(file, page.n);
  const ar = info ? info.w / info.h : 600 / 848;
  const [zoom, setZoom] = useState(1);
  const [space, setSpace] = useState(false);
  const [sizing, setSizing] = useState(false);
  const [sizeTag, setSizeTag] = useState({ w: 0, h: 0 });
  const spaceOn = useRef(false);
  const pan = useRef<{ x: number; y: number; l: number; t: number } | null>(null);
  /** Điểm dưới con trỏ cần giữ yên khi zoom (tỉ lệ trong trang + vị trí con trỏ). */
  const anchor = useRef<{ fx: number; fy: number; cx: number; cy: number } | null>(null);
  /** Trang đang hiện: một trang, hoặc cặp 1–2, 3–4… ở chế độ hai trang. */
  const shown = twin
    ? [safePi - (safePi % 2), safePi - (safePi % 2) + 1].filter((k) => k < data.pages.length)
    : [safePi];
  const pw =
    Math.max(
      200,
      Math.min((box.W * 0.94 - (shown.length - 1) * 16) / shown.length, box.H * 0.94 * ar, 980),
    ) * zoom;
  const ph = pw / ar;
  /** Thu phóng để cả chiều cao trang vừa khung (trừ đệm khung 12 px mỗi bên). */
  const fitV = () => {
    const base = pw / zoom;
    const z = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, (box.H - 24) / (base / ar)));
    setZoom(Math.round(z * 100) / 100);
    requestAnimationFrame(() => stage.current?.scrollTo({ top: 0, left: 0 }));
  };
  useLayoutEffect(() => {
    const a = anchor.current;
    const el = stage.current;
    anchor.current = null;
    if (!a || !el) return;
    const pg = el.querySelector<HTMLElement>('[data-testid="pdf-page"]');
    if (!pg) return;
    const r = pg.getBoundingClientRect();
    el.scrollLeft += r.left + a.fx * r.width - a.cx;
    el.scrollTop += r.top + a.fy * r.height - a.cy;
  }, [zoom]);
  /** Ctrl + lăn chuột: phóng / thu trang quanh con trỏ. */
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const on = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const pg = el.querySelector<HTMLElement>('[data-testid="pdf-page"]');
      if (pg) {
        const r = pg.getBoundingClientRect();
        anchor.current = {
          fx: (e.clientX - r.left) / r.width,
          fy: (e.clientY - r.top) / r.height,
          cx: e.clientX,
          cy: e.clientY,
        };
      }
      setZoom((z) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z * Math.exp(-e.deltaY / 400))));
    };
    el.addEventListener('wheel', on, { passive: false });
    return () => el.removeEventListener('wheel', on);
  }, []);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    /* Đo kích thước ngoài (gồm thanh cuộn): thanh cuộn hiện / mất không làm đổi cỡ gốc của trang → không rung. */
    const measure = () =>
      setBox((b) =>
        b.W === el.offsetWidth && b.H === el.offsetHeight
          ? b
          : { W: el.offsetWidth, H: el.offsetHeight },
      );
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    let off = false;
    void file.text(page.n).then((b) => !off && setBits(b));
    return () => {
      off = true;
      setBits([]);
    };
  }, [file, page.n]);
  const blocks = useMemo(() => (info ? textBlocks(bits, info.w, info.h) : []), [bits, info]);

  /* ---- thay đổi qua lịch sử ---- */
  const change = useCallback((f: (d: PdfData) => PdfData) => {
    const at = Date.now();
    setHist((h) => record(h, f(h.present), at));
  }, []);
  const upPage = useCallback(
    (f: (p: PdfPage) => PdfPage, at = safePi) =>
      change((d) => ({ ...d, pages: d.pages.map((p, i) => (i === at ? f(p) : p)) })),
    [change, safePi],
  );
  const setPi = useCallback((i: number) => {
    setPiRaw(i);
    setSel([]);
    setEditing(null);
  }, []);
  const setSize = (s: SizeKey) => {
    setSizeState(s);
    try {
      localStorage.setItem(SIZE_KEY, s);
    } catch {
      /* không có bộ nhớ */
    }
  };
  const setShape = (s: '' | 'tick' | 'under') => {
    setShapeState(s);
    try {
      localStorage.setItem(SHAPE_KEY, s);
    } catch {
      /* không có bộ nhớ */
    }
  };

  /** Xóa mục (không xóa mục khóa); báo kèm "Hoàn tác". */
  const remove = useCallback(
    (ids: string[]) => {
      const can = ids.filter((i) => {
        const it = findItem(page, i);
        return it && !it.v.lock;
      });
      if (!can.length) {
        if (ids.length) toast('Mục đang khóa, mở khóa trước khi xóa.', 'warn');
        return;
      }
      upPage((p) => ({
        ...p,
        views: p.views.filter((x) => !can.includes(x.id)),
        regions: normSteps(p.regions.filter((x) => !can.includes(x.id))),
        media: p.media.filter((x) => !can.includes(x.id)),
      }));
      setSel((s) => s.filter((x) => !can.includes(x)));
      setEditing(null);
      toast(can.length > 1 ? `Đã xóa ${can.length} mục.` : 'Đã xóa.', 'info', {
        label: 'Hoàn tác',
        run: () => setHist((h) => undo(h)),
      });
    },
    [page, upPage],
  );

  /* ---- tạo mục ---- */
  const nextStep = () => page.regions.reduce((m, r) => Math.max(m, r.step), 0) + 1;
  const addRegion = (kind: PdfRegion['kind'], rect: Rect, extra: Partial<PdfRegion> = {}) => {
    const r: PdfRegion = { id: newId('r'), kind, ...clampRect(rect), step: nextStep(), ...extra };
    if (kind === 'fill') r.text = r.text ?? '';
    if (kind === 'ring' && shape) r.shape = shape;
    if (kind === 'paint') r.color = color;
    upPage((p) => ({ ...p, regions: [...p.regions, r] }));
    setSel([r.id]);
    setTab('ans');
    if (kind === 'fill') setEditing(r.id);
    return r;
  };
  const centered = (rect: Rect, h: number): Rect => ({
    ...rect,
    y: rect.y + rect.h / 2 - h / 2,
    h,
  });
  const addView = (rect: Rect) => {
    const v: PdfView = { id: newId('v'), ...clampRect(rect) };
    upPage((p) => ({ ...p, views: [...p.views, v] }));
    setSel([v.id]);
    setTab('view');
  };
  const addMedia = (kind: PdfMedia['kind'], rect?: Rect) => {
    const r =
      rect ??
      (kind === 'image'
        ? { x: 0.3, y: 0.3, w: 0.3, h: 0.2 }
        : { x: 0.46, y: 0.02, w: 0.06, h: 0.06 * ar });
    const m: PdfMedia = { id: newId('m'), kind, ...clampRect(r) };
    upPage((p) => ({ ...p, media: [...p.media, m] }));
    setSel([m.id]);
    setTab('media');
  };

  /** Thêm nút Audio / Video giữa trang (kéo tới chỗ cần đặt; tải tệp ở tab Media). */
  const addMark = (kind: 'audio' | 'video') => {
    const m: PdfMedia = { id: newId('m'), kind, x: 0.43, y: 0.45, w: 0.075, h: 0.052 };
    upPage((p) => ({ ...p, media: [...p.media, m] }));
    setSel([m.id]);
    setTab('media');
    setTool('select');
  };

  /* ---- Tìm chỗ trống, Dán đáp án ---- */
  /** Ô trống của trang đang thao tác: chỉ ô Điền chưa có đáp án (ô Đánh dấu mặc định là đúng nên không tính trống; không đụng ô khóa). */
  const clearEmpty = async () => {
    const ids = page.regions
      .filter((r) => !r.lock && r.kind === 'fill' && !(r.text ?? '').trim())
      .map((r) => r.id);
    if (!ids.length) return toast('Trang này không có ô trống.', 'warn');
    const ok = await confirmDialog({
      title: `Xóa ${ids.length} ô trống ở trang ${safePi + 1}?`,
      body: 'Xóa ô Điền chưa có đáp án trong trang này (ô Đánh dấu giữ nguyên). Có thể hoàn tác.',
      confirmLabel: 'Xóa',
      danger: true,
    });
    if (ok.ok) remove(ids);
  };
  const findBlank = () => {
    if (!bits.length || !info) return toast('Trang này không có chữ để tìm.', 'warn');
    const blanks = findBlanks(bits, info.w, info.h).filter(
      (b) =>
        !overlapsExisting(
          b,
          page.regions.filter((r) => r.kind === 'fill'),
        ),
    );
    if (!blanks.length) return toast('Không tìm thấy chỗ trống mới.', 'warn');
    const base = nextStep();
    const made = blanks.map<PdfRegion>((b, i) => ({
      id: newId('r'),
      kind: 'fill',
      x: b.x,
      y: b.y,
      w: b.w,
      h: b.h,
      step: base + i,
      text: '',
    }));
    upPage((p) => ({ ...p, regions: [...p.regions, ...made] }));
    setSel([made[0]!.id]);
    setEditing(made[0]!.id);
    setTab('ans');
    toast(`Đã thêm ${made.length} ô Điền.`);
  };
  const pasteAns = async () => {
    const r = await confirmDialog({
      title: 'Dán đáp án',
      body: 'Mỗi dòng một đáp án, gán cho các ô Điền theo thứ tự bước.',
      confirmLabel: 'Gán',
      input: { label: 'Đáp án', value: '', type: 'textarea', required: true },
    });
    if (!r.ok) return;
    const lines = r.value.split(/\r?\n/);
    upPage((p) => ({ ...p, regions: pasteAnswers(p.regions, lines) }));
    toast('Đã gán đáp án.');
  };

  /* ---- lưu, dạy ---- */
  /** Số phiên bản trên máy chủ và bản đã ghi được; các lần gửi nối tiếp nhau để không tự vượt phiên bản. */
  const rev = useRef(got.editRev);
  const sent = useRef(save$(initial));
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  /** Đã bỏ phần ở đây ("Tải bản mới", "Lưu thành bản sao"): rời màn không ghi, không giữ nữa. */
  const dropped = useRef(false);
  const send = (d: PdfData) => {
    const str = save$(d);
    const run = chain.current.then(async () => {
      if (str === sent.current) return;
      rev.current = await lib.savePdf(id, d, rev.current);
      sent.current = str;
    });
    chain.current = run.catch(() => undefined);
    return run;
  };
  const keep = (d: PdfData) => writeKept(user, id, { editRev: rev.current, data: d });
  const solveStale = async () => {
    const choice = await askStale();
    if (!choice) return;
    try {
      dropped.current = true;
      if (choice === 'copy') await saveCopy(lib, id, live.current.data);
      dropKept(user, id);
      if (choice === 'reload') reload();
    } catch (e) {
      dropped.current = false;
      toast((e as Error).message, 'error');
    }
  };
  const doSave = async () => {
    if (trouble === 'stale') {
      void solveStale();
      return false;
    }
    if (busy) return false;
    setBusy(true);
    const str = save$(data);
    try {
      await send(data);
      setSavedStr(str);
      setFailedStr('');
      setTrouble('');
      return true;
    } catch (e) {
      setFailedStr(str);
      keep(live.current.data);
      if (e instanceof StaleItem) {
        setTrouble('stale');
        void solveStale();
      } else if (e instanceof Offline) setTrouble('offline');
      else {
        setTrouble('failed');
        toast((e as Error).message, 'error');
      }
      return false;
    } finally {
      setBusy(false);
    }
  };
  /* Tự lưu: sau khi ngừng sửa khoảng 0,8 s; rời màn thì lưu nốt phần còn lại. */
  const saveRef = useRef(doSave);
  const sendRef = useRef(send);
  const keepRef = useRef(keep);
  const live = useRef({ str: '', data });
  useEffect(() => {
    saveRef.current = doSave;
    sendRef.current = send;
    keepRef.current = keep;
    live.current = { str: save$(data), data };
  });
  useEffect(() => {
    if (!dirty || busy || trouble === 'stale' || save$(data) === failedStr) return;
    const t = setTimeout(() => void saveRef.current(), 800);
    return () => clearTimeout(t);
  }, [dirty, busy, data, failedStr, trouble]);
  /* Chưa gửi được thì giữ trên máy; đã gửi hết thì bỏ phần giữ. */
  useEffect(() => {
    if (dropped.current) return;
    if (!dirty) {
      dropKept(user, id);
      return;
    }
    const t = setTimeout(() => keepRef.current(data), 500);
    return () => clearTimeout(t);
  }, [dirty, data, user, id]);
  /* Mất mạng: có mạng lại thì tự lưu (máy chủ tắt không báo "có mạng" nên thử thêm mỗi 10 s). */
  useEffect(() => {
    if (trouble !== 'offline') return;
    const again = () => setFailedStr('');
    addEventListener('online', again);
    const t = setInterval(again, 10_000);
    return () => {
      removeEventListener('online', again);
      clearInterval(t);
    };
  }, [trouble]);
  useEffect(() => {
    const unsent = () => !dropped.current && live.current.str !== sent.current;
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!unsent()) return;
      keepRef.current(live.current.data);
      e.preventDefault();
    };
    addEventListener('beforeunload', onUnload);
    return () => {
      removeEventListener('beforeunload', onUnload);
      if (!unsent()) return;
      const d = live.current.data;
      keepRef.current(d);
      void sendRef.current(d).then(
        () => dropKept(user, id),
        () => undefined,
      );
    };
  }, [user, id]);
  const teachHere = async () => {
    if (dirty && !(await doSave())) return;
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
    go(`#/pf/${encodeURIComponent(id)}?p=${safePi}`);
  };

  /* ---- tọa độ, tìm mục ---- */
  const point = (e: { clientX: number; clientY: number }) => {
    const r = overlay.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };
  const hitAt = (p: { x: number; y: number }): Item | null => {
    const tol = 0.004;
    for (const m of [...page.media].reverse())
      if (!m.hide && contains(grow(m, tol), p.x, p.y)) return { kind: 'media', v: m };
    for (const r of [...page.regions].reverse())
      if (!r.hide && contains(grow(r, tol), p.x, p.y)) return { kind: 'region', v: r };
    const e = 0.012;
    for (const v of [...page.views].reverse()) {
      if (v.hide || v.lock) continue;
      const inX = p.x >= v.x - e && p.x <= v.x + v.w + e;
      const inY = p.y >= v.y - e && p.y <= v.y + v.h + e;
      const edge =
        (inX && (Math.abs(p.y - v.y) < e || Math.abs(p.y - (v.y + v.h)) < e)) ||
        (inY && (Math.abs(p.x - v.x) < e || Math.abs(p.x - (v.x + v.w)) < e));
      const label = p.x > v.x + v.w - 0.16 && p.x < v.x + v.w && p.y > v.y && p.y < v.y + 0.035;
      if (edge || label) return { kind: 'view', v };
    }
    return null;
  };
  const selItems = sel.map((i) => findItem(page, i)).filter((x): x is Item => !!x);
  const selBox = boundsOf(selItems.map((i) => i.v));

  const moveRects = (rects: Map<string, Rect>) =>
    upPage((p) => {
      let np = p;
      for (const [rid, r] of rects) np = mapItem(np, rid, (x) => ({ ...x, ...r }));
      return np;
    });

  /** Giữ Shift: khóa độ dời theo phương ngang hoặc dọc (phương có độ dời lớn hơn, tính theo điểm ảnh). */
  const axis = (dx: number, dy: number, lock: boolean): [number, number] => {
    if (!lock) return [dx, dy];
    return Math.abs(dx * pw) >= Math.abs(dy * ph) ? [dx, 0] : [0, dy];
  };

  /** Trang còn lại của chế độ hai trang (nếu có) và vùng của nó trên màn. */
  const altOverlay = () =>
    twin
      ? (stage.current?.querySelector<HTMLElement>('[data-testid="pdf-overlay-alt"]') ?? null)
      : null;
  const overAlt = (e: { clientX: number; clientY: number }) => {
    const a = altOverlay()?.getBoundingClientRect();
    return (
      !!a &&
      e.clientX >= a.left &&
      e.clientX <= a.right &&
      e.clientY >= a.top &&
      e.clientY <= a.bottom
    );
  };
  /** Thả các mục đang kéo lên trang còn lại: chuyển hẳn sang trang đó, giữ điểm cầm so với con trỏ. */
  const dropToAlt = (d: Extract<Drag, { t: 'move' }>, e: { clientX: number; clientY: number }) => {
    const to = shown.find((k) => k !== safePi);
    const a = altOverlay()?.getBoundingClientRect();
    if (to === undefined || !a) return;
    const gb = boundsOf([...d.orig.values()])!;
    const tx = (e.clientX - a.left) / a.width - (d.start.x - gb.x);
    const ty = (e.clientY - a.top) / a.height - (d.start.y - gb.y);
    const from = safePi;
    change((pd) => {
      const src = pd.pages[from]!;
      const dst = pd.pages[to]!;
      const at = (x: Rect & { id: string }) => {
        const o = d.orig.get(x.id)!;
        return clampRect({ x: tx + (o.x - gb.x), y: ty + (o.y - gb.y), w: x.w, h: x.h });
      };
      const mv = <T extends Rect & { id: string }>(xs: T[]) =>
        xs.filter((x) => d.ids.includes(x.id)).map((x) => ({ ...x, ...at(x) }));
      const regions = mv(src.regions);
      const steps = [...new Set(regions.map((r) => r.step))].sort((p, q) => p - q);
      const base = dst.regions.reduce((m, r) => Math.max(m, r.step), 0) + 1;
      const moved = regions.map((r) => ({ ...r, step: base + steps.indexOf(r.step) }));
      const keep = <T extends { id: string }>(xs: T[]) => xs.filter((x) => !d.ids.includes(x.id));
      return {
        ...pd,
        pages: pd.pages.map((p, i) =>
          i === from
            ? {
                ...p,
                views: keep(p.views),
                regions: normSteps(keep(p.regions)),
                media: keep(p.media),
              }
            : i === to
              ? {
                  ...p,
                  views: [...p.views, ...mv(src.views)],
                  regions: normSteps([...p.regions, ...moved]),
                  media: [...p.media, ...mv(src.media)],
                }
              : p,
        ),
      };
    });
    setPiRaw(to);
    setSel(d.ids);
  };

  /* ---- con trỏ ---- */
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.pe-ui')) return;
    if (editing) setEditing(null);
    if (spaceOn.current && stage.current) {
      overlay.current!.setPointerCapture(e.pointerId);
      pan.current = {
        x: e.clientX,
        y: e.clientY,
        l: stage.current.scrollLeft,
        t: stage.current.scrollTop,
      };
      return;
    }
    const pt = point(e);
    overlay.current!.setPointerCapture(e.pointerId);
    if (tool === 'select') {
      const hit = hitAt(pt);
      if (hit) {
        const id = hit.v.id;
        let ids = sel;
        const tog = e.shiftKey && sel.includes(id) ? id : undefined;
        if (e.shiftKey) ids = sel.includes(id) ? sel : [...sel, id];
        else if (!sel.includes(id)) ids = [id];
        setSel(ids);
        if (hit.kind === 'region') setTab('ans');
        else setTab(hit.kind === 'view' ? 'view' : 'media');
        const movable = ids
          .map((i) => findItem(page, i))
          .filter((x): x is Item => !!x && !x.v.lock);
        /* Alt + kéo: để nguyên bản gốc, kéo các bản sao. */
        if (e.altKey) {
          const rs = movable.filter((x) => x.kind === 'region').map((x) => x.v as PdfRegion);
          const ms = movable.filter((x) => x.kind === 'media').map((x) => x.v as PdfMedia);
          const made = addCopies(rs, ms, 0);
          if (made.length) {
            const o = new Map<string, Rect>();
            let k = 0;
            for (const v of [...rs, ...ms]) o.set(made[k++]!, { x: v.x, y: v.y, w: v.w, h: v.h });
            drag.current = { t: 'move', ids: made, start: pt, orig: o };
            return;
          }
        }
        drag.current = {
          t: 'move',
          tog,
          ids: movable.map((m) => m.v.id),
          start: pt,
          orig: new Map(movable.map((m) => [m.v.id, { x: m.v.x, y: m.v.y, w: m.v.w, h: m.v.h }])),
        };
      } else {
        if (!e.shiftKey) setSel([]);
        drag.current = { t: 'marq', start: pt };
      }
      return;
    }
    drag.current = { t: 'draw', start: pt };
    if (tool === 'paint' && form === 'free') {
      free.current = [pt];
      setFreeLine([pt]);
    }
  };
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pn = pan.current;
    if (pn && stage.current) {
      stage.current.scrollLeft = pn.l - (e.clientX - pn.x);
      stage.current.scrollTop = pn.t - (e.clientY - pn.y);
      return;
    }
    const d = drag.current;
    if (!d) return;
    const pt = point(e);
    if (d.t === 'move') {
      const [dx, dy] = axis(pt.x - d.start.x, pt.y - d.start.y, e.shiftKey);
      if (Math.abs(dx) + Math.abs(dy) < 0.002) return;
      d.moved = true;
      const rects = new Map<string, Rect>();
      for (const [rid, o] of d.orig) rects.set(rid, clampRect({ ...o, x: o.x + dx, y: o.y + dy }));
      if (rects.size && !e.shiftKey) {
        /* Hít cả nhóm theo khung bao: nhóm dời đúng bằng độ lệch hít. */
        const others = itemsOf(page)
          .filter((i) => !d.ids.includes(i.v.id) && !i.v.hide)
          .map((i) => i.v as Rect);
        const gb = boundsOf([...rects.values()])!;
        const s = snapRect(gb, others, ar);
        const ox = s.rect.x - gb.x;
        const oy = s.rect.y - gb.y;
        for (const [rid, r] of rects) rects.set(rid, clampRect({ ...r, x: r.x + ox, y: r.y + oy }));
        setGuides({ x: s.gx, y: s.gy });
      }
      moveRects(rects);
      setDropAlt(overAlt(e));
    } else if (d.t === 'resize') {
      /* Một tay nắm ở góc phải dưới: co giãn cả nhóm theo khung bao. */
      /* Góc trái trên đứng yên; góc phải dưới đi theo độ dời của con trỏ (mọi hướng). */
      const [rx, ry] = axis(pt.x - d.start.x, pt.y - d.start.y, e.shiftKey);
      let bw = Math.max(0.01, d.box.w + rx);
      let bh = Math.max(0.006, d.box.h + ry);
      if (!e.shiftKey) {
        /* Hít cạnh phải / dưới vào mép trang, lề trong và cạnh đối tượng khác. */
        const others = itemsOf(page)
          .filter((i) => !d.orig.has(i.v.id) && !i.v.hide)
          .map((i) => i.v as Rect);
        const s = snapCorner({ ...d.box, w: bw, h: bh }, others, ar);
        bw = Math.max(0.01, s.w);
        bh = Math.max(0.006, s.h);
        setGuides({ x: s.gx, y: s.gy });
      }
      const sx = bw / d.box.w;
      const sy = bh / d.box.h;
      const rects = new Map<string, Rect>();
      for (const [rid, o] of d.orig)
        rects.set(
          rid,
          clampRect({
            x: d.box.x + (o.x - d.box.x) * sx,
            y: d.box.y + (o.y - d.box.y) * sy,
            w: Math.max(0.01, o.w * sx),
            h: Math.max(0.006, o.h * sy),
          }),
        );
      moveRects(rects);
      setSizeTag({ w: bw, h: bh });
    } else if (d.t === 'marq') {
      setMarq(rectOf(d.start, pt));
    } else if (tool === 'link') {
      setLinkPreview({ a: d.start, b: pt });
    } else if (tool === 'paint' && form === 'free') {
      free.current.push(pt);
      setFreeLine([...free.current]);
    } else {
      setPreview(rectOf(d.start, pt));
    }
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pan.current) {
      pan.current = null;
      return;
    }
    const d = drag.current;
    drag.current = null;
    setSizing(false);
    setGuides({ x: [], y: [] });
    setDropAlt(false);
    if (!d) return;
    if (d.t === 'move' && d.moved && d.ids.length && overAlt(e)) {
      dropToAlt(d, e);
      return;
    }
    const pt = point(e);
    if (d.t === 'move' && d.tog && !d.moved) setSel(sel.filter((x) => x !== d.tog));
    if (d.t === 'marq') {
      const m = rectOf(d.start, pt);
      setMarq(null);
      if (m.w > 0.004 || m.h > 0.004) {
        const picked = pickIn(
          [...page.regions, ...page.media].filter((x) => !x.hide),
          m,
        ).map((x) => x.id);
        setSel(e.shiftKey ? [...new Set([...sel, ...picked])] : picked);
      }
      return;
    }
    if (d.t !== 'draw') return;
    setPreview(null);
    setLinkPreview(null);
    const r = rectOf(d.start, pt);
    const click = r.w < 0.006 && r.h < 0.006;
    const sh = SIZE_H[size];
    if (tool === 'link') {
      const dx = pt.x - d.start.x;
      const dy = pt.y - d.start.y;
      if (Math.abs(dx) < 0.004 && Math.abs(dy) < 0.004) return;
      const up = dx * dy < 0;
      addRegion(
        'link',
        {
          x: Math.min(d.start.x, pt.x),
          y: Math.min(d.start.y, pt.y),
          w: Math.max(0.01, Math.abs(dx)),
          h: Math.max(0.01, Math.abs(dy)),
        },
        { d: up ? 'up' : 'dn', fl: dx < 0, ok: true },
      );
      return;
    }
    if (tool === 'view') {
      if (click) {
        const b = blocks.find((x) => contains(x, pt.x, pt.y));
        if (b) addView({ x: 0.02, y: b.y - 0.01, w: 0.96, h: b.h + 0.02 });
      } else addView(r);
      return;
    }
    if (tool === 'image') {
      if (!click) addMedia('image', r);
      return;
    }
    if (tool === 'paint') {
      if (form === 'free') {
        const line = thin(free.current, MAX_PAINT_PTS);
        free.current = [];
        setFreeLine([]);
        const bb = line.length >= 3 ? rectOf(...bounds2(line)) : null;
        if (bb && (bb.w >= 0.006 || bb.h >= 0.006)) {
          const bw = Math.max(bb.w, 0.003);
          const bh = Math.max(bb.h, 0.003);
          addRegion('paint', bb, {
            color,
            form: 'free',
            pts: line.flatMap((p) => [
              Math.round(Math.min(1, Math.max(0, (p.x - bb.x) / bw)) * 1e3) / 1e3,
              Math.round(Math.min(1, Math.max(0, (p.y - bb.y) / bh)) * 1e3) / 1e3,
            ]),
          });
          return;
        }
        addRegion('paint', { x: pt.x - 0.07, y: pt.y - 0.012, w: 0.14, h: 0.024 }, { color });
        return;
      }
      addRegion('paint', click ? { x: pt.x - 0.07, y: pt.y - 0.012, w: 0.14, h: 0.024 } : r, {
        color,
        ...(form === 'ellipse' ? { form: 'ellipse' as const } : {}),
      });
      return;
    }
    if (tool === 'fill') {
      if (click) {
        const blank = info
          ? findBlanks(bits, info.w, info.h).find((b) => contains(b, pt.x, pt.y))
          : undefined;
        if (blank) addRegion('fill', blank);
        else addRegion('fill', centered({ x: pt.x - 0.07, y: pt.y, w: 0.14, h: sh }, sh));
      } else addRegion('fill', r.h <= 0.04 ? centered(r, sh) : r);
      return;
    }
    if (tool === 'ring') {
      if (click) {
        const w = info ? wordAt(bits, pt.x, pt.y, info.w, info.h) : null;
        addRegion(
          'ring',
          w
            ? centered({ ...w, x: w.x - 0.004, w: w.w + 0.008 }, sh)
            : centered({ x: pt.x - 0.05, y: pt.y, w: 0.1, h: sh }, sh),
          { ok: true },
        );
      } else addRegion('ring', r.h <= 0.04 ? centered(r, sh) : r, { ok: true });
      return;
    }
    if (tool === 'cover') {
      if (click) {
        const l = info ? lineAt(bits, pt.x, pt.y, info.w, info.h) : null;
        addRegion('cover', l ?? { x: pt.x - 0.1, y: pt.y - 0.02, w: 0.2, h: 0.04 });
      } else addRegion('cover', r);
    }
  };
  const onDouble = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('.pe-ui')) return;
    const hit = hitAt(point(e));
    if (hit?.kind === 'region' && hit.v.kind === 'fill' && !hit.v.lock) {
      setSel([hit.v.id]);
      setEditing(hit.v.id);
    }
  };
  /** Mục co giãn được (không khóa; không phải đường nối, nút Audio / Video). */
  const sizable = selItems.filter(
    (i) =>
      !i.v.lock &&
      !(i.kind === 'region' && i.v.kind === 'link') &&
      !(i.kind === 'media' && i.v.kind !== 'image'),
  );
  const sizeBox = boundsOf(sizable.map((i) => i.v));
  const startResize = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!sizeBox) return;
    overlay.current!.setPointerCapture(e.pointerId);
    setSizing(true);
    drag.current = {
      t: 'resize',
      start: point(e),
      box: sizeBox,
      orig: new Map(sizable.map((i) => [i.v.id, { x: i.v.x, y: i.v.y, w: i.v.w, h: i.v.h }])),
    };
  };

  /* ---- Quick menu: sửa nhanh ---- */
  const patch = (ids: string[], f: (r: PdfRegion) => PdfRegion) =>
    upPage((p) => ({
      ...p,
      regions: normSteps(p.regions.map((r) => (ids.includes(r.id) && !r.lock ? f(r) : r))),
    }));
  /** Thêm bản sao của ô vùng / media (lệch `off`), chọn các bản sao; trả về id mới. */
  const addCopies = (regions: PdfRegion[], media: PdfMedia[], off: number): string[] => {
    let step = nextStep();
    const rs = regions.map((r) => ({
      ...r,
      id: newId('r'),
      x: Math.min(1 - r.w, r.x + off),
      y: Math.min(1 - r.h, r.y + off),
      step: step++,
      lock: undefined,
    }));
    const ms = media.map((m) => ({
      ...m,
      id: newId('m'),
      x: Math.min(1 - m.w, m.x + off),
      y: Math.min(1 - m.h, m.y + off),
      lock: undefined,
    }));
    if (!rs.length && !ms.length) return [];
    upPage((p) => ({ ...p, regions: [...p.regions, ...rs], media: [...p.media, ...ms] }));
    const ids = [...rs, ...ms].map((m) => m.id);
    setSel(ids);
    return ids;
  };
  const dup = (ids: string[]) =>
    addCopies(
      page.regions.filter((r) => ids.includes(r.id)),
      page.media.filter((m) => ids.includes(m.id)),
      0.012,
    );
  const joinPrev = (ids: string[]) =>
    upPage((p) => ({
      ...p,
      regions: normSteps(
        p.regions.map((r) =>
          ids.includes(r.id) && !r.lock ? { ...r, step: Math.max(1, r.step - 1) } : r,
        ),
      ),
    }));
  const applySize = (ids: string[], s: SizeKey) => {
    setSize(s);
    upPage((p) => ({
      ...p,
      regions: p.regions.map((r) =>
        ids.includes(r.id) && !r.lock && r.kind !== 'cover' && r.kind !== 'link'
          ? { ...r, ...resizeTo(r, s) }
          : r,
      ),
    }));
  };
  const fillMode = (r: PdfRegion) => (r.h >= MULTI_H ? 'multi' : 'one');
  void fillMode;

  /** Bấm lên trang còn lại (chế độ hai trang): chuyển trang đó thành trang đang thao tác rồi xử lý lần bấm. */
  const takeover = useRef<React.PointerEvent<HTMLDivElement> | null>(null);
  const takeOver = (e: React.PointerEvent<HTMLDivElement>, k: number) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('.pe-ui')) return;
    takeover.current = {
      button: e.button,
      target: e.target,
      clientX: e.clientX,
      clientY: e.clientY,
      shiftKey: e.shiftKey,
      altKey: e.altKey,
      pointerId: e.pointerId,
    } as unknown as React.PointerEvent<HTMLDivElement>;
    setPi(k);
  };
  useLayoutEffect(() => {
    const t = takeover.current;
    if (!t) return;
    takeover.current = null;
    onDown(t);
  });
  useEffect(() => {
    if (!mediaOpen) return;
    const off = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('.pe-menuwrap')) setMediaOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMediaOpen(false);
    document.addEventListener('pointerdown', off);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', off);
      document.removeEventListener('keydown', esc);
    };
  }, [mediaOpen]);
  /* ---- bàn phím ---- */
  const focusVal = useRef<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = !!t.closest('input,textarea,select,[contenteditable]');
      const mod = e.ctrlKey || e.metaKey;
      const kc = (e.key || '').toLowerCase();
      const isZ = kc === 'z' || e.code === 'KeyZ';
      const isY = kc === 'y' || e.code === 'KeyY';
      if (mod && (isZ || isY)) {
        const el = t as HTMLInputElement;
        const untouched = typing && focusVal.current !== null && el.value === focusVal.current;
        if (!typing || untouched) {
          e.preventDefault();
          if (typing) el.blur();
          if (isY || e.shiftKey) setHist((h) => redo(h));
          else setHist((h) => undo(h));
        }
        return;
      }
      if (typing) return;
      if (e.code === 'Space' && !mod) {
        e.preventDefault();
        spaceOn.current = true;
        setSpace(true);
        return;
      }
      if (mod && kc === 'a') {
        e.preventDefault();
        setSel([...page.regions, ...page.media].filter((x) => !x.lock && !x.hide).map((x) => x.id));
        return;
      }
      if (mod && (kc === 'c' || kc === 'x')) {
        const c = {
          regions: page.regions.filter((r) => sel.includes(r.id)),
          media: page.media.filter((m) => sel.includes(m.id)),
        };
        const n = c.regions.length + c.media.length;
        if (!n) return;
        e.preventDefault();
        clip = c;
        if (kc === 'x') remove(sel);
        else toast(`Đã chép ${n} ô.`);
        return;
      }
      if (mod && kc === 'v') {
        e.preventDefault();
        addCopies(clip.regions, clip.media, 0.012);
        return;
      }
      if (mod && kc === '0') {
        e.preventDefault();
        setZoom(1);
        return;
      }
      if (mod && kc === 'd') {
        e.preventDefault();
        dup(sel);
        return;
      }
      if (mod) return;
      const arrow = (
        { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<
          string,
          [number, number]
        >
      )[e.key];
      if (arrow && sel.length) {
        /* Phím mũi tên dịch mục đang chọn 1 px (Shift: 10 px) theo trang 600 px. */
        const step = e.shiftKey ? 10 : 1;
        const rects = new Map<string, Rect>();
        for (const i of selItems)
          if (!i.v.lock && i.kind !== 'view')
            rects.set(
              i.v.id,
              clampRect({
                x: i.v.x + (arrow[0] * step) / 600,
                y: i.v.y + (arrow[1] * step) / 848,
                w: i.v.w,
                h: i.v.h,
              }),
            );
        if (rects.size) {
          e.preventDefault();
          moveRects(rects);
        }
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (sel.length) {
          e.preventDefault();
          remove(sel);
        }
        return;
      }
      if (e.key === 'Escape') {
        if (sel.length) setSel([]);
        else setTool('select');
        return;
      }
      const tl = TOOLS.find((x) => x.key.toLowerCase() === kc);
      if (tl) {
        setTool(tl.id);
        e.preventDefault();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      spaceOn.current = false;
      setSpace(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onUp);
    };
  });
  useEffect(() => {
    const on = (e: FocusEvent) => {
      const t = e.target as HTMLInputElement;
      focusVal.current = t.tagName === 'TEXTAREA' || t.tagName === 'INPUT' ? t.value : null;
    };
    document.addEventListener('focusin', on, true);
    return () => document.removeEventListener('focusin', on, true);
  }, []);

  const empties = data.pages.reduce((n, p) => n + emptyFills(p).length, 0);
  const ctx: EditCtx = {
    lib,
    itemId: id,
    file,
    data,
    pi: safePi,
    page,
    setPi,
    sel,
    setSel,
    tab,
    setTab,
    editing,
    setEditing,
    change,
    upPage,
    remove,
    size,
    blocks,
  };
  const regionSel = selItems
    .filter((i): i is Extract<Item, { kind: 'region' }> => i.kind === 'region')
    .map((i) => i.v);
  /** Một trang trong màn soạn; trang đang thao tác (`act`) đủ điều khiển, trang kia nhận một lần bấm để chuyển sang. */
  const renderPage = (k: number) => {
    const pg = data.pages[k]!;
    const act = k === safePi;
    const sl = act ? sel : [];
    return (
      <div
        key={pg.n}
        className={`pe-page${twin && act ? ' is-act' : ''}${twin && !act && dropAlt ? ' is-drop' : ''}`}
        style={{ width: pw, height: ph, ['--u' as string]: pw / 600 }}
        data-testid={act ? 'pdf-page' : 'pdf-page-alt'}
      >
        <PageCanvas file={file} n={pg.n} width={pw} className="pe-page__canvas" />
        <div
          ref={act ? overlay : undefined}
          className={`pe-ov pe-ov--${act ? tool : 'select'}${space && act ? ' pe-ov--pan' : ''}`}
          onPointerDown={act ? onDown : (e) => takeOver(e, k)}
          onPointerMove={act ? onMove : undefined}
          onPointerUp={act ? onUp : undefined}
          onDoubleClick={act ? onDouble : undefined}
          data-testid={act ? 'pdf-overlay' : 'pdf-overlay-alt'}
        >
          {pg.views.map((v, i) =>
            v.hide ? null : (
              <div
                key={v.id}
                className={`pe-view${v.lock ? ' pe-view--lock' : ''}${sl.includes(v.id) ? ' pe-sel' : ''}`}
                style={pct(v)}
                data-testid="pdf-view"
                data-id={v.id}
              >
                <span className="pe-view__tag pe-ui">
                  Vùng nhìn {i + 1}
                  <button
                    type="button"
                    className="pe-lock"
                    aria-label={v.lock ? 'Mở khóa vùng nhìn' : 'Khóa vùng nhìn'}
                    onClick={(e) => {
                      e.stopPropagation();
                      upPage(
                        (p) => mapItem(p, v.id, (x) => ({ ...x, lock: x.lock ? undefined : true })),
                        k,
                      );
                    }}
                  >
                    <Icon name={v.lock ? 'lock' : 'unlock'} />
                  </button>
                </span>
              </div>
            ),
          )}
          {pg.regions.map((r) =>
            r.hide ? null : (
              <RegionEdit
                key={r.id}
                r={r}
                page={pg}
                pw={pw}
                ph={ph}
                selected={sl.includes(r.id)}
                editing={editing === r.id}
                onDelete={() => (act ? remove([r.id]) : setPi(k))}
                onPick={() => {
                  if (!act) setPi(k);
                  setSel([r.id]);
                  setTab('ans');
                }}
                onText={(t) =>
                  upPage(
                    (p) => ({
                      ...p,
                      regions: p.regions.map((x) => (x.id === r.id ? { ...x, text: t } : x)),
                    }),
                    k,
                  )
                }
                onDone={(dir) => {
                  setEditing(null);
                  if (!dir) return;
                  const fills = [...pg.regions]
                    .filter((x) => x.kind === 'fill')
                    .sort((a, b) => a.step - b.step);
                  const at = fills.findIndex((x) => x.id === r.id);
                  const nx = fills[at + 1];
                  if (nx) {
                    setSel([nx.id]);
                    setEditing(nx.id);
                  }
                }}
              />
            ),
          )}
          {pg.media.map((m) =>
            m.hide ? null : (
              <div
                key={m.id}
                className={`pe-media pe-media--${m.kind}${sl.includes(m.id) ? ' pe-sel' : ''}`}
                style={pct(m)}
                data-testid="pdf-media-mark"
                data-id={m.id}
              >
                {m.kind === 'image' ? (
                  <>
                    <span className="pe-media__tag">Ảnh</span>
                    <span className="pe-media__z" aria-hidden="true">
                      <Icon name="fullscreen" />
                    </span>
                  </>
                ) : (
                  <span className={`pe-mb pe-mb--${m.kind}`}>
                    {m.kind === 'audio' ? <LectureIcon name="volume" /> : <PlayMark />}
                  </span>
                )}
                {!m.lock && (
                  <button
                    type="button"
                    className="pe-x pe-ui"
                    aria-label="Xóa media"
                    data-testid="pdf-media-del"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (act) remove([m.id]);
                      else setPi(k);
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            ),
          )}
          {act && sizeBox && !editing && (
            <div className="pe-selbox" style={pct(sizeBox)} data-testid="pdf-selbox">
              {sizing && (
                <span className="pe-sizetag">
                  {Math.round(sizeTag.w * 600)} × {Math.round(sizeTag.h * 848)}
                </span>
              )}
              <span
                className="pe-handle pe-ui"
                data-testid="pdf-handle"
                aria-label="Kéo để đổi cỡ"
                onPointerDown={startResize}
              />
            </div>
          )}
          {(act ? guides.x : []).map((g) => (
            <i key={`gx${g}`} className="pe-guide pe-guide--x" style={{ left: `${g * 100}%` }} />
          ))}
          {(act ? guides.y : []).map((g) => (
            <i key={`gy${g}`} className="pe-guide pe-guide--y" style={{ top: `${g * 100}%` }} />
          ))}
          {act && marq && <div className="pe-marq" style={pct(marq)} />}
          {act && preview && <div className="pe-draft" style={pct(preview)} />}
          {act && linkPreview && (
            <svg className="pe-linkdraft" viewBox="0 0 1 1" preserveAspectRatio="none">
              <line
                x1={linkPreview.a.x}
                y1={linkPreview.a.y}
                x2={linkPreview.b.x}
                y2={linkPreview.b.y}
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          )}
          {act && freeLine.length > 1 && (
            <svg className="pe-linkdraft" viewBox="0 0 1 1" preserveAspectRatio="none">
              <polygon
                points={freeLine.map((p) => `${p.x},${p.y}`).join(' ')}
                vectorEffect="non-scaling-stroke"
                data-testid="pdf-free-draft"
              />
            </svg>
          )}
          {act && selBox && selItems.length > 0 && !editing && (
            <QuickBar
              key={sel.join(',')}
              box={selBox}
              items={selItems}
              regions={regionSel}
              color={color}
              setColor={setColor}
              shape={shape}
              setShape={setShape}
              onSize={(s) =>
                applySize(
                  regionSel.map((r) => r.id),
                  s,
                )
              }
              patch={(f) =>
                patch(
                  regionSel.map((r) => r.id),
                  f,
                )
              }
              ids={sel}
              joinPrev={() => joinPrev(regionSel.map((r) => r.id))}
              merge={() => upPage((p) => ({ ...p, regions: mergeSteps(p.regions, sel) }))}
              split={() => upPage((p) => ({ ...p, regions: splitSteps(p.regions, sel) }))}
              dup={() => dup(sel)}
              del={() => remove(sel)}
              lock={() =>
                upPage((p) => {
                  let np = p;
                  const to = !selItems.every((i) => i.v.lock);
                  for (const i of selItems)
                    np = mapItem(np, i.v.id, (x) => ({ ...x, lock: to ? true : undefined }));
                  return np;
                })
              }
              hide={() => {
                upPage((p) => {
                  let np = p;
                  for (const i of selItems) np = mapItem(np, i.v.id, (x) => ({ ...x, hide: true }));
                  return np;
                });
                setSel([]);
              }}
            />
          )}
        </div>
      </div>
    );
  };
  return (
    <div className="pe" data-testid="pdf-edit">
      <header className="pe-head">
        <a className="pe-back" href={`#/thu-vien/${encodeURIComponent(id)}`}>
          <Icon name="chevronLeft" /> Mục
        </a>
        <h1 className="pe-title" title={got.title}>
          {got.title}
        </h1>
        <span className="pe-dirty acc-muted" data-testid="pdf-dirty" role="status">
          {!dirty && !busy
            ? ''
            : trouble === 'offline'
              ? 'Mất mạng · đã giữ trên máy'
              : trouble === 'stale'
                ? 'Bản đã đổi nơi khác'
                : trouble === 'failed'
                  ? 'Chưa lưu'
                  : 'Đang lưu…'}
        </span>
        {dirty && trouble && (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="pdf-retry"
            disabled={busy}
            onClick={() => void doSave()}
          >
            {trouble === 'stale' ? 'Xử lý…' : 'Thử lại'}
          </button>
        )}
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pdf-undo"
          disabled={!hist.past.length}
          onClick={() => setHist((h) => undo(h))}
          title="Hoàn tác (Ctrl+Z)"
        >
          <Icon name="undo" /> Hoàn tác
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="pdf-redo"
          disabled={!hist.future.length}
          onClick={() => setHist((h) => redo(h))}
          title="Làm lại (Ctrl+Y hoặc Ctrl+Shift+Z)"
        >
          <Icon name="redo" /> Làm lại
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--soft"
          data-testid="pdf-teach"
          onClick={() => void teachHere()}
        >
          <Icon name="play" /> Dạy
        </button>
      </header>
      <div className="pe-body">
        <section className="pe-canvas" aria-label="Trang">
          <div className="pe-tools" role="toolbar" aria-label="Công cụ">
            {TOOLS.filter((t) => t.id !== 'image').map((t) => (
              <button
                key={t.id}
                type="button"
                className={tool === t.id ? 'ui-btn ui-btn--primary' : 'ui-btn'}
                aria-pressed={tool === t.id}
                data-testid={`tool-${t.id}`}
                title={`${t.name} (${t.key}): ${t.hint}`}
                onClick={() => setTool(t.id)}
              >
                <ToolIcon id={t.id} />
                {t.name}
              </button>
            ))}
            <div className="pe-menuwrap">
              <button
                type="button"
                className={tool === 'image' ? 'ui-btn ui-btn--primary' : 'ui-btn'}
                aria-haspopup="menu"
                aria-expanded={mediaOpen}
                data-testid="tool-media"
                title="Ảnh, Audio, Video"
                onClick={() => setMediaOpen((o) => !o)}
              >
                <span className="pe-ticon pe-ticon--lt" aria-hidden="true">
                  <LectureIcon name="volume" />
                </span>
                Audio
                <Icon name="chevronDown" />
              </button>
              {mediaOpen && (
                <div className="pe-menu" role="menu" data-testid="tool-media-menu">
                  <button
                    type="button"
                    role="menuitem"
                    className="pe-menu__it"
                    data-testid="tool-image"
                    title={`Ảnh (H): ${TOOLS.find((t) => t.id === 'image')!.hint}`}
                    onClick={() => {
                      setTool('image');
                      setMediaOpen(false);
                    }}
                  >
                    <ToolIcon id="image" />
                    Ảnh
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="pe-menu__it"
                    data-testid="tool-audio"
                    title="Thêm nút Audio"
                    onClick={() => {
                      addMark('audio');
                      setMediaOpen(false);
                    }}
                  >
                    <span className="pe-ticon pe-ticon--lt" aria-hidden="true">
                      <LectureIcon name="volume" />
                    </span>
                    Audio
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="pe-menu__it"
                    data-testid="tool-video"
                    title="Thêm nút Video"
                    onClick={() => {
                      addMark('video');
                      setMediaOpen(false);
                    }}
                  >
                    <span className="pe-ticon pe-ticon--lt" aria-hidden="true">
                      <VideoMark />
                    </span>
                    Video
                  </button>
                </div>
              )}
            </div>
            {tool === 'paint' && (
              <div className="pe-forms" role="group" aria-label="Hình tô" data-testid="paint-forms">
                {(
                  [
                    ['rect', 'Hình khối', '<rect x="3" y="5" width="14" height="10" rx="1.5"/>'],
                    ['ellipse', 'Hình tròn', '<ellipse cx="10" cy="10" rx="7" ry="5.5"/>'],
                    [
                      'free',
                      'Hình tự do',
                      '<path d="M4 13c-1-5 3-8 6-6s4-2 6 1-1 7-5 7-6 1-7-2z"/>',
                    ],
                  ] as const
                ).map(([f, name, svg]) => (
                  <button
                    key={f}
                    type="button"
                    className="pe-vmode__b"
                    aria-pressed={form === f}
                    aria-label={name}
                    title={f === 'free' ? 'Hình tự do: vẽ bằng chuột, app tự khép kín' : name}
                    data-testid={`paint-form-${f}`}
                    onClick={() => setForm(f)}
                  >
                    <svg
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{ __html: svg }}
                    />
                  </button>
                ))}
                <label
                  className="pe-swatch pe-swatch--custom"
                  title="Chọn màu tự do"
                  style={{
                    background: `conic-gradient(${[...PAINT_COLORS, PAINT_COLORS[0]].join(',')})`,
                  }}
                >
                  <input
                    type="color"
                    value={color}
                    aria-label="Chọn màu tự do"
                    data-testid="paint-color-custom"
                    onChange={(e) => setColor(e.target.value)}
                  />
                </label>
              </div>
            )}
            <span className="pe-sep" />
            <button
              type="button"
              className="ui-btn ui-btn--soft pe-iconbtn"
              data-testid="pdf-find"
              aria-label="Tìm chỗ trống"
              title="Tìm chỗ trống"
              onClick={findBlank}
            >
              <ToolIcon id="find" />
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--soft pe-iconbtn"
              data-testid="pdf-paste"
              aria-label="Dán đáp án"
              title="Dán đáp án"
              onClick={() => void pasteAns()}
            >
              <ToolIcon id="paste" />
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--danger-line pe-tools__end"
              data-testid="pdf-clear-empty"
              title="Xóa ô Điền chưa có đáp án trong trang đang thao tác"
              onClick={() => void clearEmpty()}
            >
              <Icon name="trash" /> Xóa ô trống
            </button>
          </div>
          <div ref={stage} className="pe-stage" data-zoom={zoom.toFixed(2)} data-testid="pdf-stage">
            <div className="pe-spread">{shown.map((k) => renderPage(k))}</div>
          </div>
          <div className="pe-pbar">
            <button
              type="button"
              className="pe-vmode__b"
              aria-label="Trang trước"
              title="Trang trước"
              data-testid="pdf-prev"
              disabled={shown[0]! <= 0}
              onClick={() => setPi(Math.max(0, shown[0]! - shown.length))}
            >
              <Icon name="chevronLeft" />
            </button>
            <div
              className="pe-ptabs"
              role="tablist"
              aria-label="Trang của phiếu"
              data-testid="pdf-page-no"
            >
              {data.pages.map((pgi, k) => (
                <button
                  key={pgi.n}
                  type="button"
                  role="tab"
                  aria-selected={k === safePi}
                  aria-label={`Trang ${k + 1}`}
                  title={`Trang ${k + 1}`}
                  className={`pe-ptab${shown.includes(k) ? ' is-on' : ''}`}
                  data-testid={`pdf-ptab-${k + 1}`}
                  onClick={() => setPi(k)}
                >
                  {k + 1}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="pe-vmode__b"
              aria-label="Trang sau"
              title="Trang sau"
              data-testid="pdf-next"
              disabled={shown[shown.length - 1]! >= data.pages.length - 1}
              onClick={() => setPi(Math.min(data.pages.length - 1, shown[shown.length - 1]! + 1))}
            >
              <Icon name="chevronRight" />
            </button>
            <div className="pe-vmode" role="group" aria-label="Số trang hiển thị">
              <button
                type="button"
                className="pe-vmode__b"
                aria-pressed={!twin}
                aria-label="Xem một trang"
                title="Xem một trang"
                data-testid="pdf-view-1"
                onClick={() => setTwin(false)}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <rect x="5.500" y="3" width="9" height="14" rx="1.500" />
                </svg>
              </button>
              <button
                type="button"
                className="pe-vmode__b"
                aria-pressed={twin}
                aria-label="Xem hai trang"
                title="Xem hai trang (1–2, 3–4…)"
                data-testid="pdf-view-2"
                onClick={() => setTwin(true)}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <rect x="2" y="3" width="7" height="14" rx="1.500" />
                  <rect x="11" y="3" width="7" height="14" rx="1.500" />
                </svg>
              </button>
            </div>
            <div className="pe-zoom" data-testid="pdf-zoombar">
              <button
                type="button"
                className="pe-vmode__b"
                aria-label="Vừa chiều dọc"
                title="Vừa chiều dọc: đưa cả chiều cao trang vào khung"
                data-testid="pdf-zoom-fit"
                onClick={fitV}
              >
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M10 3v14M6 6l4-3 4 3M6 14l4 3 4-3" />
                </svg>
              </button>
              <input
                type="range"
                min={ZOOM_MIN * 100}
                max={ZOOM_MAX * 100}
                step={5}
                value={Math.round(zoom * 100)}
                aria-label="Thu phóng"
                data-testid="pdf-zoom"
                onChange={(e) => setZoom(Number(e.target.value) / 100)}
              />
              <span className="pe-zoom__n">{Math.round(zoom * 100)}%</span>
            </div>
          </div>
        </section>
        <PdfPanel ctx={ctx} empties={empties} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const rectOf = (a: { x: number; y: number }, b: { x: number; y: number }): Rect => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  w: Math.abs(a.x - b.x),
  h: Math.abs(a.y - b.y),
});
/** Hai góc (trên trái, dưới phải) bao các điểm. */
const bounds2 = (
  p: { x: number; y: number }[],
): [{ x: number; y: number }, { x: number; y: number }] => [
  { x: Math.min(...p.map((q) => q.x)), y: Math.min(...p.map((q) => q.y)) },
  { x: Math.max(...p.map((q) => q.x)), y: Math.max(...p.map((q) => q.y)) },
];
const grow = (r: Rect, d: number): Rect => ({
  x: r.x - d,
  y: r.y - d,
  w: r.w + 2 * d,
  h: r.h + 2 * d,
});
const pct = (r: Rect) => ({
  left: `${r.x * 100}%`,
  top: `${r.y * 100}%`,
  width: `${r.w * 100}%`,
  height: `${r.h * 100}%`,
});

/** Một ô đáp án trên màn soạn: nền xanh lơ mờ, số bước nhỏ, ✕ đỏ chỉ chữ ở góc. */
function RegionEdit({
  r,
  page,
  pw,
  ph,
  selected,
  editing,
  onDelete,
  onPick,
  onText,
  onDone,
}: {
  r: PdfRegion;
  page: PdfPage;
  pw: number;
  ph: number;
  selected: boolean;
  editing: boolean;
  onDelete: () => void;
  onPick: () => void;
  onText: (t: string) => void;
  onDone: (next: boolean) => void;
}) {
  void page;
  const bad = r.ok === false;
  const multi = r.h >= MULTI_H;
  const up = r.d === 'up';
  // Nối: số bước ở điểm đầu, ✕ ở điểm cuối.
  const a = { x: 0, y: up ? 100 : 0 };
  const b = { x: 100, y: up ? 0 : 100 };
  const start = r.fl ? b : a;
  const endp = r.fl ? a : b;
  const boxStyle = pct(r);
  return (
    <div
      className={`pe-rg pe-rg--${r.kind}${r.shape ? ` sh-${r.shape}` : ''}${bad ? ' bad' : ''}${selected ? ' pe-sel' : ''}${r.lock ? ' pe-rg--lock' : ''}`}
      style={boxStyle}
      data-testid={`pdf-rg-${r.kind}`}
      data-id={r.id}
      data-step={r.step}
    >
      {r.kind === 'fill' &&
        (editing ? (
          <textarea
            className="pe-input pe-ui"
            autoFocus
            rows={1}
            defaultValue={r.text ?? ''}
            data-testid="pdf-fill-input"
            style={{ fontSize: Math.max(11, (multi ? SIZE_H.M : r.h) * ph * 0.56) }}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => onText(e.target.value)}
            onBlur={() => onDone(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onDone(true);
              } else if (e.key === 'Tab') {
                e.preventDefault();
                onDone(true);
              } else if (e.key === 'Escape') {
                e.stopPropagation();
                onDone(false);
              }
              e.stopPropagation();
            }}
            onPointerDown={(e) => e.stopPropagation()}
          />
        ) : (
          <span
            className="pe-fill"
            style={{ fontSize: Math.max(11, (multi ? SIZE_H.M : r.h) * ph * 0.56) }}
          >
            {r.text ? r.text : <em>…</em>}
          </span>
        ))}
      {r.kind === 'ring' && r.shape === 'tick' && (
        <span className="pe-tick">{bad ? '✗' : '✓'}</span>
      )}
      {r.kind === 'cover' && <span className="pe-cover">{r.label || 'Che'}</span>}
      {r.kind === 'paint' && <PaintShape r={r} />}
      {r.kind === 'link' && (
        <svg className="pe-link" viewBox="0 0 100 100" preserveAspectRatio="none">
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <span
        className="pe-stepno pe-ui"
        style={r.kind === 'link' ? { left: `${start.x}%`, top: `${start.y}%` } : undefined}
        onPointerDown={(e) => {
          e.stopPropagation();
          onPick();
        }}
      >
        {r.step}
      </span>
      {!r.lock && (
        <button
          type="button"
          className="pe-x pe-ui"
          aria-label="Xóa ô"
          data-testid="pdf-del"
          style={
            r.kind === 'link' ? { left: `${endp.x}%`, top: `${endp.y}%`, right: 'auto' } : undefined
          }
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
        >
          ✕
        </button>
      )}
      <i hidden>{pw}</i>
    </div>
  );
}

/** Thanh nhanh nổi trên mục đang chọn (một ô hoặc nhóm). */
function QuickBar(props: {
  box: Rect;
  items: Item[];
  regions: PdfRegion[];
  color: string;
  setColor: (c: string) => void;
  shape: '' | 'tick' | 'under';
  setShape: (s: '' | 'tick' | 'under') => void;
  onSize: (s: SizeKey) => void;
  patch: (f: (r: PdfRegion) => PdfRegion) => void;
  ids: string[];
  joinPrev: () => void;
  merge: () => void;
  split: () => void;
  dup: () => void;
  del: () => void;
  lock: () => void;
  hide: () => void;
}) {
  const { box, items, regions } = props;
  const group = items.length > 1;
  const one = items.length === 1 ? items[0]! : null;
  const k = one?.kind === 'region' ? one.v.kind : null;
  const below = box.y < 0.09;
  const style = {
    left: `${(box.x + box.w / 2) * 100}%`,
    top: `${(below ? box.y + box.h : box.y) * 100}%`,
    transform: below ? 'translate(-50%, 10px)' : 'translate(-50%, calc(-100% - 22px))',
  };
  const sizes = (
    <span className="pe-qgrp">
      {(['S', 'M', 'L'] as SizeKey[]).map((s) => (
        <button
          key={s}
          type="button"
          className="ui-btn"
          data-testid={`q-size-${s}`}
          aria-label={`Cỡ ${s}`}
          onClick={() => props.onSize(s)}
        >
          {s}
        </button>
      ))}
    </span>
  );
  const okBtns = (
    <span className="pe-qgrp">
      <button
        type="button"
        className="ui-btn"
        data-testid="q-ok"
        onClick={() => props.patch((r) => ({ ...r, ok: undefined }))}
      >
        ✓ Đúng
      </button>
      <button
        type="button"
        className="ui-btn"
        data-testid="q-bad"
        onClick={() => props.patch((r) => ({ ...r, ok: false }))}
      >
        ✗ Sai
      </button>
    </span>
  );
  const shapes = (
    <span className="pe-qgrp">
      {(
        [
          ['', 'Khoanh'],
          ['tick', '✓'],
          ['under', 'Gạch chân'],
        ] as const
      ).map(([s, n]) => (
        <button
          key={s || 'ring'}
          type="button"
          className="ui-btn"
          aria-pressed={one?.kind === 'region' && (one.v.shape ?? '') === s}
          data-testid={`q-shape-${s || 'ring'}`}
          onClick={() => {
            props.setShape(s);
            props.patch((r) => {
              const { shape: _drop, ...rest } = r;
              void _drop;
              return s ? { ...rest, shape: s } : rest;
            });
          }}
        >
          {n}
        </button>
      ))}
    </span>
  );
  const [open, setOpen] = useState(false);
  // Chỉ chọn ô Điền / Đánh dấu: có nút đưa chiều cao về cỡ S ngay khi menu còn thu gọn.
  const quickS = items.every(
    (i) => i.kind === 'region' && (i.v.kind === 'fill' || i.v.kind === 'ring'),
  );
  return (
    <div
      className={`pe-quick pe-ui${open ? '' : ' pe-quick--shut'}`}
      style={style}
      role="toolbar"
      aria-label="Chỉnh nhanh"
      data-testid="pdf-quick"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {!open && quickS && (
        <button
          type="button"
          className="ui-iconbtn"
          aria-label="Đưa chiều cao về cỡ S"
          title="Cỡ S"
          data-testid="q-quick-s"
          onClick={() => props.onSize('S')}
        >
          S
        </button>
      )}
      <button
        type="button"
        className="ui-iconbtn"
        aria-label={open ? 'Thu gọn menu nhanh' : 'Mở menu nhanh'}
        aria-expanded={open}
        data-testid="q-more"
        onClick={() => setOpen((v) => !v)}
      >
        <Icon name="more" />
      </button>
      {open && (
        <>
          {group && regions.length > 1 && (
            <>
              {sizes}
              {okBtns}
              <button type="button" className="ui-btn" data-testid="q-merge" onClick={props.merge}>
                Gộp một bước
              </button>
              <button type="button" className="ui-btn" data-testid="q-split" onClick={props.split}>
                Tách từng bước
              </button>
            </>
          )}
          {one && k === 'fill' && sizes}
          {one && k === 'ring' && (
            <>
              {shapes}
              {okBtns}
              {sizes}
            </>
          )}
          {one && k === 'link' && (
            <>
              {okBtns}
              <button
                type="button"
                className="ui-btn"
                data-testid="q-flip"
                onClick={() => props.patch((r) => ({ ...r, d: r.d === 'up' ? 'dn' : 'up' }))}
              >
                Lật
              </button>
            </>
          )}
          {one && k === 'cover' && (
            <input
              className="pe-qinput"
              placeholder="Tên vùng"
              aria-label="Tên vùng"
              defaultValue={one.kind === 'region' ? (one.v.label ?? '') : ''}
              key={one.v.id}
              onChange={(e) => props.patch((r) => ({ ...r, label: e.target.value }))}
              onKeyDown={(e) => e.stopPropagation()}
            />
          )}
          {one && k === 'paint' && (
            <span className="pe-qgrp">
              {PAINT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="pe-swatch"
                  style={{ background: c }}
                  aria-label={`Màu ${c}`}
                  aria-pressed={one.kind === 'region' && one.v.color === c}
                  onClick={() => {
                    props.setColor(c);
                    props.patch((r) => ({ ...r, color: c }));
                  }}
                />
              ))}
              <label
                className="pe-swatch pe-swatch--custom"
                title="Chọn màu tự do"
                style={{
                  background: `conic-gradient(${[...PAINT_COLORS, PAINT_COLORS[0]].join(',')})`,
                }}
              >
                <input
                  type="color"
                  value={one.kind === 'region' && one.v.color ? one.v.color : props.color}
                  aria-label="Chọn màu tự do"
                  data-testid="q-color-custom"
                  onChange={(e) => {
                    props.setColor(e.target.value);
                    props.patch((r) => ({ ...r, color: e.target.value }));
                  }}
                />
              </label>
            </span>
          )}
          {regions.length > 0 && (
            <button type="button" className="ui-btn" data-testid="q-prev" onClick={props.joinPrev}>
              Cùng bước trước
            </button>
          )}
          <button type="button" className="ui-btn" data-testid="q-lock" onClick={props.lock}>
            {items.every((i) => i.v.lock) ? 'Mở khóa' : 'Khóa'}
          </button>
          <button type="button" className="ui-btn" data-testid="q-hide" onClick={props.hide}>
            Ẩn
          </button>
          <button type="button" className="ui-btn" data-testid="q-dup" onClick={props.dup}>
            Nhân đôi
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            data-testid="q-del"
            onClick={props.del}
          >
            Xóa
          </button>
        </>
      )}
    </div>
  );
}

void intersects;
void sizeOf;

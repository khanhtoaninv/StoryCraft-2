// FreeQuiz (phiên 19): không vẽ câu hỏi / đáp án; chỉ vẽ lớp tương tác chồng lên các đối tượng của
// layer mà câu trỏ tới (đánh dấu chọn / đúng / sai, nút Submit, mở đáp án, làm lại) và đổi chỗ các đáp án
// khi đảo ngẫu nhiên. Vị trí đáp án đo trên DOM nên đúng cả với đối tượng nằm trong Block.
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { ViewCtx } from '../ObjectView';
import { LectureIcon } from '../icons';
import { unit } from '../theme';
import { DEFAULT_SCALE, lookVars } from './model';
import {
  blankOk,
  blanksOf,
  correctResp,
  isAnswered,
  startQuiz,
  type QState,
  type Question,
  type QuizAction,
  type QuizRun,
} from './quiz';
import {
  blankOptions,
  blanksOfObj,
  freeQuizOf,
  freeQuizToQuiz,
  refKey,
  shuffleRefs,
  sortRefs,
  type FQuestion,
  type FRef,
} from './freeQuizLogic';
import type { Obj } from '../../core/types';

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Ô trống: cỡ chữ (đơn vị logic) để ô nhập cùng cỡ với chữ của Text. */
  fs?: number;
}
type Mark = 'sel' | 'ok' | 'no' | 'key' | 'pick';

const FIXED_RAND = () => 0.999999;
const keepKeys = (e: { key: string; stopPropagation(): void }) => {
  if ([' ', 'ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp', 'Enter'].includes(e.key))
    e.stopPropagation();
};
const center = (r: Rect) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
const union = (list: Rect[]): Rect | null => {
  if (!list.length) return null;
  const x = Math.min(...list.map((r) => r.x));
  const y = Math.min(...list.map((r) => r.y));
  return {
    x,
    y,
    w: Math.max(...list.map((r) => r.x + r.w)) - x,
    h: Math.max(...list.map((r) => r.y + r.h)) - y,
  };
};

/** Phần tử DOM của một đáp án (nhóm: mọi thành viên). */
function elementsOf(root: ParentNode, key: string, objs: Obj[]): HTMLElement[] {
  const ids = key.startsWith('g:')
    ? objs.filter((o) => o.group === key.slice(2)).map((o) => o.id)
    : [key.split('#')[0]];
  return ids.flatMap((id) => {
    const el = root.querySelector<HTMLElement>(`[data-oid="${CSS.escape(id)}"]`);
    if (!el) return [];
    if (key.includes('#')) {
      return [
        ...el.querySelectorAll<HTMLElement>(`[data-blank="${CSS.escape(key.split('#')[1])}"]`),
      ];
    }
    return [el];
  });
}

let measureCtx: CanvasRenderingContext2D | null = null;
/** Độ rộng (px bố cục) của chữ khi vẽ bằng phông của phần tử `el`. */
function textWidth(text: string, el: HTMLElement): number {
  measureCtx ??= document.createElement('canvas').getContext('2d');
  if (!measureCtx) return 0;
  const cs = getComputedStyle(el);
  measureCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  return measureCtx.measureText(text).width;
}

/** Chữ phản hồi theo theme (như Quiz Card). */
function fbText(tok: Record<string, unknown>, kind: QState['last']): string {
  if (kind === 'ok') return String(tok.okText ?? 'Great!');
  if (kind === 'no') return String(tok.noText ?? 'Try again!');
  if (kind === 'fail') return String(tok.failText || (tok.wrongText ?? 'Incorrect'));
  return '';
}

export function FreeQuizLayer({ obj, ctx }: { obj: Obj; ctx: ViewCtx }) {
  const objs = ctx.layer.objects;
  const cfg = useMemo(() => freeQuizOf(obj), [obj]);
  const quiz = useMemo(() => freeQuizToQuiz(obj, objs), [obj, objs]);
  const liveRun = ctx.quizRuns?.[obj.id];
  const live = !!ctx.play && ctx.vis !== undefined && !!liveRun && !!ctx.onQuiz;
  const still = useMemo(() => startQuiz(quiz, FIXED_RAND), [quiz]);
  const run: QuizRun = live ? liveRun! : still;
  const act = (a: QuizAction) => ctx.onQuiz?.(obj.id, a);
  const taskReveal = live && !!ctx.quizReveal?.[obj.id];
  const [peek, setPeek] = useState<Record<string, boolean>>({});
  /** Chỗ sai (bản 10) đang mở ô gõ. */
  const [fixOpen, setFixOpen] = useState<string | null>(null);
  const selected = !ctx.play && !!ctx.selection?.includes(obj.id);
  const theme = ctx.course.theme;
  const tok = (theme.tokens.quiz ?? {}) as Record<string, unknown>;
  const u = unit(ctx.course.frame);
  const { vars, fontPx } = lookVars(
    theme,
    ctx.course.frame,
    DEFAULT_SCALE,
    undefined,
    'quiz',
    ctx.density,
  );

  // ----- Đo vị trí đáp án (tọa độ logic, gốc = góc trên trái của đối tượng FreeQuiz) -----
  const selfRef = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Record<string, Rect>>({});
  const applied = useRef(new Map<HTMLElement, string>());
  const hidden = useRef(new Set<HTMLElement>());
  /** Ô trống đã giãn theo chữ đang gõ (phiên 20). */
  const grown = useRef(new Set<HTMLElement>());
  const allKeys = useMemo(() => {
    const out = new Set<string>();
    for (const q of cfg.questions)
      for (const r of [
        ...(q.options ?? []),
        ...(q.items ?? []),
        ...(q.zones ?? []),
        ...(q.blanks ?? []),
        ...(q.pairs ?? []).flatMap((p) => [p.left, p.right]),
      ])
        if (r) out.add(refKey(r as FRef));
    return [...out];
  }, [cfg]);

  // Độ dời của từng đáp án: đảo vị trí (khi dạy) + chỗ thả (Phân loại).
  const [drops, setDrops] = useState<Record<string, { dx: number; dy: number }>>({});
  /** Vật đang kéo (Phân loại). */
  const [dragKey, setDragKey] = useState<string | null>(null);
  /** Vật của câu Phân loại đã làm lại (chưa thả lần nào) thì về chỗ cũ: chỉ giữ chỗ thả khi câu có trả lời. */
  const sortAlive = useMemo(() => {
    const out = new Set<string>();
    for (const f of cfg.questions)
      if (f.kind === 'sort' && (run.qs[f.id]?.resp.length ?? 0) > 0)
        for (const r of sortRefs(f)) out.add(refKey(r));
    return out;
  }, [cfg, run]);
  const shuf = useMemo(() => {
    const out: Record<string, { dx: number; dy: number }> = {};
    if (live)
      for (const f of cfg.questions) {
        if (!f.shuffle) continue;
        const s = run.qs[f.id];
        const slots = shuffleRefs(f).map(refKey);
        if (!s || slots.length < 2) continue;
        // `order[i]` = đáp án đứng ở chỗ thứ i (id đáp án, hoặc chỉ số với Ghép cặp / Phân loại).
        const placed = s.order.map((v) =>
          /^\d+$/.test(v) && !slots.includes(v) ? slots[Number(v)] : v,
        );
        placed.forEach((key, i) => {
          const from = boxes[key];
          const to = boxes[slots[i]];
          if (!key || !from || !to || key === slots[i]) return;
          const a = center(from);
          const b = center(to);
          out[key] = { dx: b.x - a.x, dy: b.y - a.y };
        });
      }
    return out;
  }, [live, cfg, run, boxes]);
  const shift = useMemo(() => {
    const out = { ...shuf };
    for (const [k, d] of Object.entries(drops)) {
      if (!sortAlive.has(k) && dragKey !== k) continue;
      const o = out[k] ?? { dx: 0, dy: 0 };
      out[k] = { dx: o.dx + d.dx, dy: o.dy + d.dy };
    }
    return out;
  }, [shuf, drops, sortAlive, dragKey]);

  // Đo lại sau mọi lần vẽ (đối tượng của layer đổi chỗ / cỡ); chỉ đặt state khi số đo đổi.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const self = selfRef.current?.parentElement;
    const root = self?.closest('[data-layer]') ?? self?.parentElement;
    if (!self || !root) return;
    const sr = self.getBoundingClientRect();
    const k = self.offsetWidth ? sr.width / self.offsetWidth : 1;
    // Bỏ độ dời đang áp khi đo để có chỗ gốc của đáp án (áp lại ở cuối). Tắt chuyển tiếp `translate` của
    // đối tượng khi dạy (lecture.css) trong lúc đo: không thì đo trúng chỗ đang dời dở, độ dời bị cộng hai
    // lần và đáp án nhảy sai chỗ sau khi chọn (D7-32).
    const still = new Set<HTMLElement>(applied.current.keys());
    for (const el of still) {
      el.style.transition = 'none';
      el.style.removeProperty('translate');
    }
    // Câu Điền khi dạy: chưa gõ thì ô giữ độ rộng gốc; gõ dài hơn thì ô trống trong Text giãn theo chữ
    // (các chữ sau dồn theo) để ô nhập không che chữ đã gõ (phiên 20).
    for (const el of grown.current) {
      el.style.removeProperty('min-width');
      el.style.removeProperty('display');
    }
    const grow = new Set<HTMLElement>();
    if (live)
      for (const f of cfg.questions) {
        if (f.kind !== 'fill') continue;
        const resp = run.qs[f.id]?.resp ?? [];
        (f.blanks ?? []).forEach((r, i) => {
          const text = resp[i] ?? '';
          if (!text) return;
          for (const el of elementsOf(root, refKey(r), objs)) {
            const need = textWidth(text, el) + 0.6 * parseFloat(getComputedStyle(el).fontSize);
            if (need <= el.offsetWidth) continue;
            el.style.display = 'inline-block';
            el.style.minWidth = `${Math.ceil(need)}px`;
            grow.add(el);
          }
        });
      }
    grown.current = grow;
    const next: Record<string, Rect> = {};
    for (const key of allKeys) {
      const els = elementsOf(root, key, objs);
      const rects = els.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          x: (r.left - sr.left) / k,
          y: (r.top - sr.top) / k,
          w: r.width / k,
          h: r.height / k,
        };
      });
      const b = union(rects);
      if (b && key.includes('#')) b.fs = Math.round(parseFloat(getComputedStyle(els[0]).fontSize));
      if (b) next[key] = b;
    }
    const same =
      Object.keys(next).length === Object.keys(boxes).length &&
      Object.entries(next).every(([key, r]) => {
        const o = boxes[key];
        return (
          o &&
          Math.abs(o.x - r.x) < 0.5 &&
          Math.abs(o.y - r.y) < 0.5 &&
          Math.abs(o.w - r.w) < 0.5 &&
          Math.abs(o.h - r.h) < 0.5
        );
      });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- vị trí đáp án chỉ đo được sau khi layer đã vẽ
    if (!same) setBoxes(next);
    // Áp độ dời bằng thuộc tính `translate` (không đụng `transform` do React đặt).
    const want = new Map<HTMLElement, string>();
    for (const [key, d] of Object.entries(shift))
      if (d.dx || d.dy)
        for (const el of elementsOf(root, key, objs)) want.set(el, `${d.dx}px ${d.dy}px`);
    for (const [el] of applied.current) if (!want.has(el)) el.style.removeProperty('translate');
    for (const [el, v] of want) {
      el.style.transition = 'none';
      el.style.translate = v;
      still.add(el);
    }
    applied.current = want;
    // Áp xong mới trả chuyển tiếp (đọc offsetWidth để trình duyệt chốt vị trí, không chạy hiệu ứng dời).
    if (still.size) void root.getBoundingClientRect();
    for (const el of still) el.style.removeProperty('transition');
    // Ô trống của câu Điền khi dạy: ẩn chữ gốc (đáp án), ô nhập vẽ đè đúng chỗ.
    const hide = new Set<HTMLElement>();
    if (live)
      for (const f of cfg.questions) {
        if (f.kind === 'fill')
          for (const r of f.blanks ?? [])
            for (const el of elementsOf(root, refKey(r), objs)) hide.add(el);
        // Sắp xếp theo từ / ký tự: ẩn chữ gốc (đáp án), thẻ vẽ đè đúng chỗ.
        if (f.kind === 'order' && f.unit && f.items?.[0])
          for (const el of elementsOf(root, refKey(f.items[0]), objs)) hide.add(el);
      }
    for (const el of hidden.current) if (!hide.has(el)) delete el.dataset.fdLive;
    for (const el of hide) el.dataset.fdLive = '1';
    hidden.current = hide;
  });
  useLayoutEffect(
    () => () => {
      for (const [el] of applied.current) el.style.removeProperty('translate');
      applied.current = new Map();
      for (const el of hidden.current) delete el.dataset.fdLive;
      hidden.current = new Set();
      for (const el of grown.current) {
        el.style.removeProperty('min-width');
        el.style.removeProperty('display');
      }
      grown.current = new Set();
    },
    [],
  );

  // ----- Phân loại: kéo vật thả vào vùng (chỉ khi dạy; dữ liệu course không đổi) -----
  const latest = useRef({ cfg, run, boxes, shuf, drops, objs, act });
  useLayoutEffect(() => {
    latest.current = { cfg, run, boxes, shuf, drops, objs, act };
  });
  useLayoutEffect(() => {
    const self = selfRef.current?.parentElement;
    const root = self?.closest<HTMLElement>('[data-layer]');
    if (!live || !self || !root) return;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const L = latest.current;
      const target = e.target as Node;
      for (const f of L.cfg.questions) {
        const st = L.run.qs[f.id];
        if (f.kind !== 'sort' || !st || st.done) continue;
        const items = sortRefs(f).map(refKey);
        const i = items.findIndex((key) =>
          elementsOf(root, key, L.objs).some((el) => el.contains(target)),
        );
        if (i < 0) continue;
        const key = items[i];
        e.preventDefault();
        e.stopPropagation();
        const k = self.offsetWidth ? self.getBoundingClientRect().width / self.offsetWidth : 1;
        const base = (L.drops[key] && st.resp.length ? L.drops[key] : null) ?? { dx: 0, dy: 0 };
        const sx = e.clientX;
        const sy = e.clientY;
        setDragKey(key);
        const place = (ev: PointerEvent) => ({
          dx: base.dx + (ev.clientX - sx) / k,
          dy: base.dy + (ev.clientY - sy) / k,
        });
        const move = (ev: PointerEvent) => setDrops((d) => ({ ...d, [key]: place(ev) }));
        const up = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          const p = place(ev);
          setDrops((d) => ({ ...d, [key]: p }));
          setDragKey(null);
          // Vùng chứa tâm vật (vật ở chỗ gốc + độ dời của đảo vị trí + chỗ thả).
          const now = latest.current;
          const b = now.boxes[key];
          const sh = now.shuf[key] ?? { dx: 0, dy: 0 };
          if (!b) return;
          const c = center({ ...b, x: b.x + sh.dx + p.dx, y: b.y + sh.dy + p.dy });
          const zi = (f.zones ?? []).findIndex((z) => {
            const r = now.boxes[refKey(z)];
            return !!r && c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h;
          });
          const cur = now.run.qs[f.id]?.resp ?? [];
          const resp = items.map((_, j) => cur[j] ?? '');
          resp[i] = zi >= 0 ? String(zi) : '';
          now.act({ t: 'set', q: f.id, resp });
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        return;
      }
    };
    root.addEventListener('pointerdown', onDown, true);
    return () => root.removeEventListener('pointerdown', onDown, true);
  }, [live]);

  /** Khung hiện của đáp án (đã cộng độ dời). */
  const at = (key: string): Rect | null => {
    const b = boxes[key];
    if (!b) return null;
    const d = shift[key];
    return d ? { ...b, x: b.x + d.dx, y: b.y + d.dy } : b;
  };

  const marks: { key: string; mark: Mark; q: string; label?: string }[] = [];
  const lines: { a: string; b: string; mark: Mark | 'line' }[] = [];
  for (const f of cfg.questions) {
    const q = quiz.questions.find((x) => x.id === f.id);
    const s = run.qs[f.id];
    if (!q || !s) continue;
    const reveal = taskReveal || !!peek[f.id] || !!peek['*'] || (s.done && !s.ok);
    questionMarks(f, q, s, reveal, live).forEach((m) => marks.push({ ...m, q: f.id }));
    lines.push(...questionLines(f, q, s, reveal));
  }
  // Khi soạn và đang chọn FreeQuiz: viền nét đứt các đáp án, kèm số câu và dấu đúng.
  const authoring: { key: string; label: string; ok: boolean }[] = [];
  if (selected)
    cfg.questions.forEach((f, qi) => {
      const q = quiz.questions.find((x) => x.id === f.id);
      const want = q ? correctResp(q) : [];
      authorRefs(f).forEach(({ key, label }) =>
        authoring.push({
          key,
          label: `C${qi + 1}·${label}`,
          ok: want.includes(key) || f.kind === 'order',
        }),
      );
    });

  // ----- Nút Submit -----
  const total = {
    score: run.score,
    max: run.max,
    done: quiz.questions.every((q) => run.qs[q.id]?.done),
  };
  const bar = (qid: string | null) => {
    const list = qid ? quiz.questions.filter((q) => q.id === qid) : quiz.questions;
    const states = list.map((q) => run.qs[q.id]).filter(Boolean);
    const can =
      live && list.some((q) => !run.qs[q.id]?.done && isAnswered(q, run.qs[q.id]?.resp ?? []));
    const done = states.length > 0 && states.every((s) => s.done);
    // Đã Submit ít nhất một lần (đúng, sai còn lượt, hoặc hết lượt): hiện nút Làm lại (phiên 20).
    const submitted = states.some((s) => s.done || s.tries > 0);
    const last = qid
      ? (states[0]?.last ?? null)
      : states.some((s) => s.last === 'no')
        ? 'no'
        : done
          ? states.every((s) => s.ok)
            ? 'ok'
            : 'fail'
          : null;
    const peekKey = qid ?? '*';
    const msg =
      !qid && done ? `${fbText(tok, last)} ${total.score}/${total.max}`.trim() : fbText(tok, last);
    return (
      <div className="lfd-bar" data-testid={qid ? `freequiz-bar-${qid}` : 'freequiz-bar'}>
        <button
          type="button"
          className="lq-btn"
          data-testid="freequiz-submit"
          disabled={!can}
          onClick={(e) => {
            e.stopPropagation();
            act(qid ? { t: 'submit', q: qid } : { t: 'submit' });
          }}
        >
          {String((tok.submitText as string) ?? 'Submit')}
        </button>
        {!cfg.hideAnswer && (
          <button
            type="button"
            className="lq-btn lq-btn--line lfd-ico"
            data-testid="freequiz-peek"
            aria-label="Mở đáp án"
            aria-pressed={!!peek[peekKey]}
            title="Mở đáp án"
            disabled={!live}
            onClick={(e) => {
              e.stopPropagation();
              setPeek((p) => ({ ...p, [peekKey]: !p[peekKey] }));
            }}
          >
            <LectureIcon name="bulb" />
          </button>
        )}
        {cfg.retry && submitted && (
          <button
            type="button"
            className="lq-btn lq-btn--line lfd-ico"
            data-testid="freequiz-retry"
            aria-label="Làm lại"
            title="Làm lại"
            onClick={(e) => {
              e.stopPropagation();
              setPeek((p) => ({ ...p, [peekKey]: false }));
              if (!qid) setDrops({});
              else {
                const q = cfg.questions.find((x) => x.id === qid);
                const own = new Set(q ? shuffleRefs(q).map(refKey) : []);
                setDrops((d) => Object.fromEntries(Object.entries(d).filter(([k]) => !own.has(k))));
              }
              act(qid ? { t: 'reset', q: qid } : { t: 'reset' });
            }}
          >
            <LectureIcon name="replay" />
          </button>
        )}
        <span
          className="lfd-fb"
          role="status"
          aria-live="polite"
          data-kind={last ?? undefined}
          data-testid="freequiz-feedback"
        >
          {msg}
        </span>
      </div>
    );
  };

  // Kéo nút Submit của câu khi soạn: lưu độ lệch so với chỗ mặc định (góc dưới phải vùng đáp án).
  const dragBar = (e: ReactPointerEvent, f: FQuestion) => {
    if (ctx.play || !ctx.onFreeQuizBtn) return;
    e.stopPropagation();
    e.preventDefault();
    const self = selfRef.current?.parentElement;
    const k = self && self.offsetWidth ? self.getBoundingClientRect().width / self.offsetWidth : 1;
    const sx = e.clientX;
    const sy = e.clientY;
    const b0 = f.btn ?? { x: 0, y: 0 };
    const el = e.currentTarget as HTMLElement;
    const move = (ev: PointerEvent) => {
      el.style.translate = `${(ev.clientX - sx) / k}px ${(ev.clientY - sy) / k}px`;
    };
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      el.style.removeProperty('translate');
      const dx = (ev.clientX - sx) / k;
      const dy = (ev.clientY - sy) / k;
      if (Math.hypot(dx, dy) > 2)
        ctx.onFreeQuizBtn?.(obj.id, f.id, { x: Math.round(b0.x + dx), y: Math.round(b0.y + dy) });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const gap = 12 * u;
  const style = { ...(vars as CSSProperties), fontSize: fontPx } as CSSProperties;
  return (
    <div
      ref={selfRef}
      className="lfd lq"
      data-mode={cfg.submit}
      data-live={live ? '1' : undefined}
      style={style}
      onKeyDown={live ? keepKeys : undefined}
    >
      {/* Khi soạn: khung của đối tượng FreeQuiz (Submit theo câu thì chỉ là nhãn để chọn được). */}
      {!ctx.play && cfg.submit === 'question' && (
        <div className="lfd-tag" aria-hidden="true">
          FreeQuiz · {cfg.questions.length} câu
        </div>
      )}
      {cfg.submit === 'page' && <div className="lfd-page">{bar(null)}</div>}
      <div className="lfd-over" aria-hidden={!live || undefined}>
        <svg className="lfd-lines" aria-hidden="true">
          {lines.map((l, i) => {
            const a = at(l.a);
            const b = at(l.b);
            if (!a || !b) return null;
            const p = center(a);
            const q = center(b);
            const x1 = p.x < q.x ? a.x + a.w : a.x;
            const x2 = p.x < q.x ? b.x : b.x + b.w;
            return (
              <line
                key={i}
                x1={x1}
                y1={p.y}
                x2={x2}
                y2={q.y}
                data-mark={l.mark}
                strokeWidth={Math.max(2, 4 * u)}
              />
            );
          })}
        </svg>
        {authoring.map(({ key, label, ok }, i) => {
          const r = at(key);
          if (!r) return null;
          return (
            <div
              key={`a${i}`}
              className="lfd-mark"
              data-mark="author"
              style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
            >
              <span className="lfd-label" data-ok={ok ? '1' : undefined}>
                {label}
                {ok ? ' ✓' : ''}
              </span>
            </div>
          );
        })}
        {marks.map(({ key, mark, label }, i) => {
          const r = at(key);
          if (!r) return null;
          return (
            <div
              key={`m${i}`}
              className="lfd-mark"
              data-mark={mark}
              data-testid={`freequiz-mark-${mark}`}
              data-key={key}
              style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
            >
              {label && <span className="lfd-num">{label}</span>}
              {(mark === 'ok' || mark === 'no') && (
                <span className="lfd-tick">
                  <LectureIcon name={mark === 'ok' ? 'check' : 'cross'} />
                </span>
              )}
            </div>
          );
        })}
        {live &&
          cfg.questions.map((f) => {
            if (f.kind !== 'fill') return null;
            const q = quiz.questions.find((x) => x.id === f.id);
            const s = run.qs[f.id];
            if (!q || !s) return null;
            const reveal = taskReveal || !!peek[f.id] || !!peek['*'] || (s.done && !s.ok);
            const want = blanksOf(q);
            const graded = s.done || s.last === 'no';
            return (f.blanks ?? []).map((r, i) => {
              const b = at(refKey(r));
              if (!b) return null;
              const given = s.resp[i] ?? '';
              const right = !!want[i] && blankOk(q, given, want[i]);
              const showKey = reveal && !right;
              const mark = showKey ? 'key' : graded && given ? (right ? 'ok' : 'no') : undefined;
              const meta = blanksOfObj(objs.find((o) => o.id === r.obj) ?? obj).find(
                (x) => x.id === r.blank,
              );
              const box = {
                left: b.x,
                top: b.y,
                width: Math.max(b.w, 2 * (b.fs ?? 16)),
                height: b.h,
                fontSize: b.fs,
              };
              const setResp = (v: string) => {
                const resp = (f.blanks ?? []).map((_, j) => s.resp[j] ?? '');
                resp[i] = v;
                act({ t: 'set', q: f.id, resp });
              };
              const keyText = want[i]?.split('/')[0] ?? '';
              // Bản 10: ô chọn trong câu.
              if (meta?.kind === 'choose')
                return (
                  <select
                    key={`${f.id}:${i}`}
                    className="lfd-blank"
                    data-testid="freequiz-blank"
                    data-mark={mark}
                    aria-label={`Ô trống ${i + 1}`}
                    value={showKey ? keyText : given}
                    disabled={s.done || showKey}
                    style={box}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    onChange={(e) => setResp(e.target.value)}
                  >
                    <option value="">…</option>
                    {blankOptions(meta).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                );
              // Bản 10: chỗ sai: hiện từ sai, bấm thì thành ô gõ.
              if (
                meta?.kind === 'fix' &&
                !given &&
                !showKey &&
                !s.done &&
                fixOpen !== `${f.id}:${i}`
              )
                return (
                  <button
                    key={`${f.id}:${i}`}
                    type="button"
                    className="lfd-blank lfd-fix"
                    data-testid="freequiz-fix"
                    aria-label={`Chỗ sai ${i + 1}: ${meta.opts?.[0] ?? ''}. Bấm để sửa`}
                    style={{
                      ...box,
                      width: Math.max(b.w, textLen(meta.opts?.[0]) * (b.fs ?? 16) * 0.6),
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setFixOpen(`${f.id}:${i}`);
                    }}
                  >
                    {meta.opts?.[0] ?? ''}
                  </button>
                );
              return (
                <input
                  key={`${f.id}:${i}`}
                  className="lfd-blank"
                  data-testid="freequiz-blank"
                  data-mark={mark}
                  aria-label={`Ô trống ${i + 1}`}
                  value={showKey ? keyText : given}
                  readOnly={s.done || showKey}
                  spellCheck={false}
                  autoComplete="off"
                  ref={fixOpen === `${f.id}:${i}` && !given ? (el) => el?.focus() : undefined}
                  style={box}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter' && cfg.submit === 'question')
                      act({ t: 'submit', q: f.id });
                  }}
                  onChange={(e) => setResp(e.target.value)}
                />
              );
            });
          })}
        {live &&
          cfg.questions.map((f) => {
            if (f.kind !== 'order' || !f.unit || !f.items?.[0]) return null;
            const q = quiz.questions.find((x) => x.id === f.id);
            const s = run.qs[f.id];
            const b = at(refKey(f.items[0]));
            if (!q || !s || !b) return null;
            const reveal = taskReveal || !!peek[f.id] || !!peek['*'] || (s.done && !s.ok);
            return (
              <UnitTiles
                key={f.id}
                q={q}
                s={s}
                reveal={reveal}
                box={b}
                onSet={(resp) => act({ t: 'set', q: f.id, resp })}
              />
            );
          })}
        {cfg.submit === 'question' &&
          cfg.questions.map((f) => {
            const keys = authorRefs(f).map((x) => x.key);
            const box = union(keys.map((k) => boxes[k]).filter((r): r is Rect => !!r));
            if (!box) return null;
            const off = f.btn ?? { x: 0, y: 0 };
            return (
              <div
                key={f.id}
                className="lfd-qbar"
                data-q={f.id}
                style={{ left: box.x + box.w + off.x, top: box.y + box.h + gap + off.y }}
                onPointerDown={(e) => dragBar(e, f)}
              >
                {bar(f.id)}
              </div>
            );
          })}
      </div>
    </div>
  );
}

const textLen = (t: string | undefined) => Math.max(2, (t ?? '').length + 1);

/**
 * Thẻ của câu Sắp xếp theo từ / ký tự (bản 10): hàng trên là thẻ đã chọn theo thứ tự (bấm để bỏ), hàng
 * dưới là thẻ còn lại đã xáo (bấm để thêm).
 */
function UnitTiles({
  q,
  s,
  reveal,
  box,
  onSet,
}: {
  q: Question;
  s: QState;
  reveal: boolean;
  box: Rect;
  onSet: (resp: string[]) => void;
}) {
  const text = (id: string) => q.options?.find((o) => o.id === id)?.text ?? '';
  const want = q.answer ?? [];
  const graded = s.done || s.last === 'no';
  const picked = reveal && !s.ok ? want : s.resp;
  const rest = s.order.filter((id) => !s.resp.includes(id));
  const sep = q.unit === 'char' ? '' : ' ';
  return (
    <div
      className="lfd-tiles"
      data-unit={q.unit}
      data-testid="freequiz-tiles"
      style={{ left: box.x, top: box.y, width: box.w, minHeight: box.h }}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="lfd-tiles__row" role="group" aria-label="Câu trả lời">
        {picked.length === 0 && <span className="lfd-tiles__empty">…</span>}
        {picked.map((id, i) => {
          const mark =
            reveal && !s.ok ? 'key' : graded ? (text(want[i]) === text(id) ? 'ok' : 'no') : 'sel';
          return (
            <button
              key={`${id}:${i}`}
              type="button"
              className="lfd-tile"
              data-mark={mark}
              disabled={s.done || (reveal && !s.ok)}
              aria-label={`Bỏ thẻ ${text(id)}`}
              onClick={() => onSet(s.resp.filter((x) => x !== id))}
            >
              {text(id)}
            </button>
          );
        })}
      </div>
      {!s.done && (
        <div className="lfd-tiles__row" role="group" aria-label="Thẻ">
          {rest.map((id) => (
            <button
              key={id}
              type="button"
              className="lfd-tile"
              data-testid="freequiz-tile"
              aria-label={`Thẻ ${text(id)}`}
              onClick={() => onSet([...s.resp, id])}
            >
              {text(id)}
            </button>
          ))}
        </div>
      )}
      <span className="lfd-tiles__sr" aria-live="polite">
        {s.resp.map(text).join(sep)}
      </span>
    </div>
  );
}

/** Các đáp án của câu kèm nhãn để soạn (A, B, C… / T1, P1 / V1…). */
function authorRefs(f: FQuestion): { key: string; label: string }[] {
  const L = (i: number) => String.fromCharCode(65 + (i % 26));
  const list = (refs: FRef[] | undefined, p: (i: number) => string) =>
    (refs ?? []).map((r, i) => ({ key: refKey(r), label: p(i) }));
  switch (f.kind) {
    case 'pickOne':
    case 'pickMany':
      return list(f.options, L);
    case 'order':
      return list(f.items, (i) => String(i + 1));
    case 'fill':
      return list(f.blanks, (i) => `ô ${i + 1}`);
    case 'match':
      return (f.pairs ?? []).flatMap((p, i) => [
        { key: refKey(p.left), label: `${L(i)}` },
        { key: refKey(p.right), label: `${L(i)}'` },
      ]);
    case 'sort':
      return [...list(f.zones, (i) => `Vùng ${i + 1}`), ...list(f.items, (i) => `Vật ${i + 1}`)];
  }
}

/** Dấu trên từng đáp án theo trạng thái làm bài. */
function questionMarks(
  f: FQuestion,
  q: Question,
  s: QState,
  reveal: boolean,
  live: boolean,
): { key: string; mark: Mark; label?: string }[] {
  const out: { key: string; mark: Mark; label?: string }[] = [];
  const want = correctResp(q);
  if (f.kind === 'pickOne' || f.kind === 'pickMany') {
    for (const o of q.options ?? []) {
      const sel = s.resp.includes(o.id);
      const right = want.includes(o.id);
      if (s.done && s.ok && sel) out.push({ key: o.id, mark: 'ok' });
      else if ((s.done || s.last === 'no') && sel)
        out.push({ key: o.id, mark: right && s.done ? 'ok' : 'no' });
      else if (sel) out.push({ key: o.id, mark: 'sel' });
      else if (reveal && right) out.push({ key: o.id, mark: 'key' });
    }
  } else if (f.kind === 'order') {
    s.resp.forEach((k, i) => {
      const graded = s.done || s.last === 'no';
      out.push({
        key: k,
        mark: graded ? (want[i] === k ? 'ok' : 'no') : 'sel',
        label: String(i + 1),
      });
    });
    if (reveal)
      want.forEach((k, i) => {
        if (s.resp[i] !== k) out.push({ key: k, mark: 'key', label: String(i + 1) });
      });
  } else if (f.kind === 'match') {
    if (s.pick && live) out.push({ key: s.pick, mark: 'pick' });
  } else if (f.kind === 'sort') {
    if (s.done || s.last === 'no') {
      const groups = q.groups ?? [];
      const items = groups.flatMap((g, gi) => g.items.map((text) => ({ text, gi })));
      items.forEach((it, i) => {
        if (s.resp[i] !== undefined && s.resp[i] !== '')
          out.push({ key: it.text, mark: Number(s.resp[i]) === it.gi ? 'ok' : 'no' });
      });
    }
  } else if (f.kind === 'fill') {
    if (s.done || s.last === 'no') {
      // Dấu đúng / sai của ô trống vẽ ở ô nhập (`BlankInputs`).
    }
  }
  return out;
}

/** Đường nối của câu Ghép cặp: đã nối (chấm thì đúng / sai) và đáp án (khi mở đáp án). */
function questionLines(
  f: FQuestion,
  q: Question,
  s: QState,
  reveal: boolean,
): { a: string; b: string; mark: Mark | 'line' }[] {
  if (f.kind !== 'match') return [];
  const pairs = q.pairs ?? [];
  const out: { a: string; b: string; mark: Mark | 'line' }[] = [];
  const graded = s.done || s.last === 'no';
  pairs.forEach((p, i) => {
    const j = s.resp[i];
    if (j === undefined || j === '') return;
    const right = pairs[Number(j)];
    if (!right) return;
    out.push({
      a: p.item,
      b: right.target,
      mark: graded ? (right.target === p.target ? 'ok' : 'no') : 'line',
    });
  });
  if (reveal)
    pairs.forEach((p, i) => {
      const j = s.resp[i];
      if (j === undefined || pairs[Number(j)]?.target !== p.target)
        out.push({ a: p.item, b: p.target, mark: 'key' });
    });
  return out;
}

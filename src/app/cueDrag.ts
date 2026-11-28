// Kéo nhãn "◆ Mốc N" ở khung Script sang câu khác (SPEC §11.7): thả vào dòng nào thì mốc về cuối câu chứa dòng đó.
// Dùng pointer events để chạy cả chuột lẫn cảm ứng; tới mép khung thì tự cuộn.
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { ScriptLine } from '../core/types';
import { isTimed } from '../lecture/script';

/** Đi quá chừng này (px) mới tính là kéo; chưa tới thì vẫn là bấm. */
const SLOP = 5;
/** Vùng mép khung (px) làm danh sách tự cuộn, và bước cuộn mỗi khung hình. */
const EDGE = 40;
const SCROLL = 10;

interface Drag {
  cue: string;
  pointer: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  moved: boolean;
}

/** Dòng nhận mốc khi thả vào dòng `i`: dòng kết câu chứa dòng đó; null = không thả được. */
export function dropTarget(lines: ScriptLine[], ends: number[], i: number) {
  const l = lines[i];
  if (!l || !isTimed(l)) return null;
  const at = ends.find((e) => e > l.t1 - 0.05);
  if (at === undefined) return null;
  const line = lines.findIndex((x) => isTimed(x) && at > x.t0 + 0.05 && at <= x.t1 + 0.05);
  return { at, line: line < 0 ? i : line };
}

export function useCueDrag(
  box: RefObject<HTMLElement | null>,
  lines: ScriptLine[],
  ends: number[],
  onStart: () => void,
  onDrop: (cue: string, at: number) => void,
) {
  const drag = useRef<Drag | null>(null);
  const frame = useRef(0);
  /** Vừa kéo xong: bỏ cú bấm đi kèm lúc thả. */
  const skip = useRef(false);
  const [state, setState] = useState<{ cue: string; line: number | null } | null>(null);

  const target = () => {
    const d = drag.current;
    if (!d) return null;
    const row = document.elementFromPoint(d.x, d.y)?.closest('[data-row]');
    if (!row || !box.current?.contains(row)) return null;
    return dropTarget(lines, ends, Number(row.getAttribute('data-row')));
  };
  const show = () => {
    const d = drag.current;
    if (!d) return;
    const line = target()?.line ?? null;
    setState((s) => (s && s.cue === d.cue && s.line === line ? s : { cue: d.cue, line }));
  };
  // Vòng cuộn đọc bản mới nhất của `show` qua ref (khung vẽ lại giữa chừng).
  const latest = useRef(show);
  useEffect(() => {
    latest.current = show;
  });
  const stop = () => {
    cancelAnimationFrame(frame.current);
    drag.current = null;
    setState(null);
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  const loop = () => {
    const d = drag.current;
    const el = box.current;
    if (!d || !el) return;
    const r = el.getBoundingClientRect();
    const by = d.y < r.top + EDGE ? -SCROLL : d.y > r.bottom - EDGE ? SCROLL : 0;
    if (by) {
      el.scrollBy(0, by);
      latest.current();
    }
    frame.current = requestAnimationFrame(loop);
  };

  /** Gắn vào nhãn mốc. */
  const handle = (cue: string, onClick: () => void) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      skip.current = false;
      const { clientX: x, clientY: y, pointerId: pointer } = e;
      drag.current = { cue, pointer, x0: x, y0: y, x, y, moved: false };
      e.currentTarget.setPointerCapture(pointer);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || d.pointer !== e.pointerId) return;
      d.x = e.clientX;
      d.y = e.clientY;
      if (!d.moved) {
        if (Math.hypot(d.x - d.x0, d.y - d.y0) < SLOP) return;
        d.moved = true;
        onStart();
        frame.current = requestAnimationFrame(loop);
      }
      show();
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d || d.pointer !== e.pointerId) return;
      d.x = e.clientX;
      d.y = e.clientY;
      const to = d.moved ? target() : null;
      if (d.moved) {
        skip.current = true;
        setTimeout(() => (skip.current = false));
      }
      stop();
      if (to) onDrop(d.cue, to.at);
    },
    onPointerCancel: stop,
    onClick: () => {
      if (!skip.current) onClick();
    },
  });

  return { dragging: state?.cue ?? null, over: state?.line ?? null, handle };
}

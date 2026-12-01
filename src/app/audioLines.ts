// Lệnh trên dòng script đang chọn (SPEC §11.8 "chữ theo dòng"): nghe, che chữ, ngắt tại con trỏ, gộp dòng trên.
// Chữ sửa trong ô của dòng ở panel; quick menu trên khung và phím trong ô cùng dùng lệnh này, theo con trỏ và đoạn
// bôi đen của ô.
import { useRef } from 'react';
import { toast } from '../ui/overlay';
import { isTimed } from '../lecture/script';
import type { TrackAudio } from '../lecture/track';
import * as ops from './audioOps';
import type { AudioWork } from './useAudioWork';

/** Con trỏ cần đặt vào ô của một dòng. */
export interface LineCaret {
  line: number;
  from: number;
  to: number;
}

/** Ô chữ của dòng `i` ở panel (panel thu gọn hay đang ở thẻ khác thì không có). */
export const lineCell = (i: number) =>
  document.querySelector<HTMLTextAreaElement>(
    `textarea[data-testid="audio-cell"][data-row="${i}"]`,
  );

export function useLineCommands(work: AudioWork, track: TrackAudio) {
  /** Con trỏ chờ đặt sau lần vẽ kế tiếp. */
  const caret = useRef<LineCaret | null>(null);
  const at = work.sel.line;
  const line = work.lines[at];

  /** Chọn dòng và đưa con trỏ vào ô của dòng ở panel. */
  const focus = (i: number, from: number, to = from) => {
    caret.current = { line: i, from, to };
    work.select({ tab: 'sound', line: i, file: false });
  };
  /** Ngắt dòng tại con trỏ của ô `el` (mặc định: ô của dòng đang chọn). */
  const split = (el: HTMLTextAreaElement | null = lineCell(at)) => {
    const from = el?.selectionStart ?? 0;
    const to = el?.selectionEnd ?? from;
    if (!el || !from || from >= el.value.length)
      return toast('Đặt con trỏ giữa dòng trong ô ở panel, rồi bấm "Ngắt dòng".');
    const i = Number(el.dataset.row);
    work.apply((d) => ops.splitAt(d, i, el.value.slice(0, from), el.value.slice(to)));
    focus(i + 1, 0);
  };
  const merge = (i: number = at) => {
    if (i < 1) return;
    const head = work.lines[i - 1].html.length;
    work.apply((d) => ops.mergeLine(d, i));
    focus(i - 1, head);
  };
  const cover = () => {
    const el = lineCell(at);
    const out = el && ops.toggleMask(el.value, el.selectionStart ?? 0, el.selectionEnd ?? 0);
    if (!out) return toast('Bôi đen chữ cần che trong ô của dòng ở panel, rồi bấm "Che chữ".');
    // Giữ đoạn vừa che để bấm lại là bỏ che.
    work.apply((d) => ops.setLine(d, at, out.html));
    focus(at, out.from, out.to);
    toast(out.masked ? 'Đã che chữ.' : 'Đã bỏ che.');
  };
  return {
    focus,
    /** Con trỏ cần đặt (một lần). */
    takeCaret: () => {
      const c = caret.current;
      caret.current = null;
      return c;
    },
    canHear: !!line && isTimed(line),
    hear: () => line && isTimed(line) && track.jump(line.t0),
    split,
    merge,
    cover,
  };
}

export type LineCommands = ReturnType<typeof useLineCommands>;

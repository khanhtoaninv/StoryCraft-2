// Lệnh trên dòng script đang chọn (SPEC §11.8 "chữ theo dòng"): nghe, che chữ, ngắt tại con trỏ, gộp dòng trên.
// Nút ở panel và quick menu trên khung cùng dùng; ô chữ đang gõ cho biết con trỏ và đoạn bôi đen.
import { useRef } from 'react';
import { toast } from '../ui/overlay';
import { isTimed } from '../lecture/script';
import type { TrackAudio } from '../lecture/track';
import * as ops from './audioOps';
import type { AudioWork } from './useAudioWork';

type Field = HTMLTextAreaElement | HTMLInputElement;

export function useLineCommands(work: AudioWork, track: TrackAudio) {
  /** Ô chữ của dòng dùng gần nhất (trên khung hoặc ở panel). */
  const field = useRef<Field | null>(null);
  /** Con trỏ cần đặt sau lệnh. */
  const caret = useRef<{ from: number; to: number } | null>(null);
  const at = work.sel.line;
  const line = work.lines[at];
  const live = () => {
    const el = field.current;
    return el?.isConnected && Number(el.dataset.row) === at ? el : null;
  };

  const split = (el: Field | null = live()) => {
    const from = el?.selectionStart ?? 0;
    const to = el?.selectionEnd ?? from;
    if (!el || !from || from >= el.value.length)
      return toast('Đặt con trỏ giữa dòng, rồi bấm "Ngắt dòng".');
    work.apply((d) => ops.splitAt(d, at, el.value.slice(0, from), el.value.slice(to)));
    caret.current = { from: 0, to: 0 };
    work.wantFocus();
    work.select({ line: at + 1 });
  };
  const merge = () => {
    if (at < 1) return;
    const head = work.lines[at - 1].html.length;
    work.apply((d) => ops.mergeLine(d, at));
    caret.current = { from: head, to: head };
    work.wantFocus();
    work.select({ line: at - 1 });
  };
  const cover = () => {
    const el = live();
    const out = el && ops.toggleMask(el.value, el.selectionStart ?? 0, el.selectionEnd ?? 0);
    if (!out) return toast('Bôi đen chữ cần che trong ô của dòng, rồi bấm "Che chữ".');
    work.apply((d) => ops.setLine(d, at, out.html));
    // Giữ đoạn vừa che để bấm lại là bỏ che.
    requestAnimationFrame(() => el.setSelectionRange(out.from, out.to));
    toast(out.masked ? 'Đã che chữ.' : 'Đã bỏ che.');
  };
  return {
    /** Ô chữ vừa nhận con trỏ. */
    remember: (el: Field) => {
      field.current = el;
    },
    /** Chỗ đặt con trỏ sau lệnh vừa chạy (một lần). */
    takeCaret: () => {
      const at = caret.current;
      caret.current = null;
      return at;
    },
    canHear: !!line && isTimed(line),
    hear: () => line && isTimed(line) && track.jump(line.t0),
    split,
    merge,
    cover,
  };
}

export type LineCommands = ReturnType<typeof useLineCommands>;

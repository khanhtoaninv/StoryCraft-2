// Lệnh sửa bài Video trên phần đang soạn (SPEC §11.7 "Mốc của Video", §11.8): hàm thuần, mỗi lần gọi là một bước
// hoàn tác. Lệnh không đổi gì thì trả đúng đối tượng cũ (không thành bước hoàn tác). Câu hỏi dùng chung lệnh
// với Audio (`audioOps`).
import type { AudioImage } from '../core/audioKit';
import {
  CUE_SNAP,
  sentences,
  sortCues,
  type VideoCue,
  type VideoQuestion,
  type VideoScript,
} from '../core/videoKit';

/** Phần đang soạn mà mốc và Caption đụng tới. */
export interface CaptionParts {
  script: VideoScript | null;
  cues: VideoCue[];
  quiz: VideoQuestion[];
}

/** Lệch chừng này (giây) vẫn là đang ở cuối câu. */
const AT_END = 0.05;

/**
 * Chỗ đúng của một mốc đang ở `t`: đúng cuối câu thì giữ; giữa câu thì cuối câu đó; khoảng lặng thì cuối câu vừa
 * xong; trước câu đầu thì cuối câu đầu.
 */
function endFor(list: { t0: number; t1: number }[], t: number) {
  const at = list.find((s) => Math.abs(s.t1 - t) <= AT_END);
  if (at) return t;
  const inside = list.find((s) => s.t0 < t && t < s.t1);
  if (inside) return inside.t1;
  return [...list].reverse().find((s) => s.t1 <= t)?.t1 ?? list[0].t1;
}

export interface Settled<D> {
  draft: D;
  /** Số mốc đã dời. */
  moved: number;
  /** Số mốc gộp vào mốc trước. */
  merged: number;
}

/**
 * Đưa mọi mốc về cuối câu (để quiz không hiện khi câu chưa xong). Hai mốc về cách nhau dưới 1 giây: giữ mốc
 * trước, câu của mốc sau chuyển sang, icon về chỗ mặc định. Không có câu có thời gian thì giữ nguyên.
 */
export function settleCues<D extends CaptionParts>(d: D): Settled<D> {
  const list = sentences(d.script);
  const same = { draft: d, moved: 0, merged: 0 };
  if (!list.length || !d.cues.length) return same;
  const cues: VideoCue[] = [];
  /** Mốc bị gộp → mốc giữ lại. */
  const into = new Map<string, string>();
  let moved = 0;
  for (const c of sortCues(d.cues)) {
    const t = endFor(list, c.t);
    const near = cues.find((x) => Math.abs(x.t - t) < CUE_SNAP);
    if (near) {
      into.set(c.id, near.id);
      continue;
    }
    if (t !== c.t) moved++;
    cues.push(t === c.t ? c : { ...c, t });
  }
  if (!moved && !into.size) return same;
  const quiz = into.size
    ? d.quiz.map((q) => {
        const to = q.cue ? into.get(q.cue) : undefined;
        if (!to) return q;
        const next = { ...q, cue: to };
        delete next.pos;
        return next;
      })
    : d.quiz;
  return { draft: { ...d, cues: sortCues(cues), quiz }, moved, merged: into.size };
}

/** Câu báo khi mốc vừa tự dời (null = không có gì đổi). */
export function cueNote({ moved, merged }: { moved: number; merged: number }) {
  const parts = [
    moved ? `Đã dời ${moved} mốc về cuối câu.` : '',
    merged ? `Gộp ${merged} mốc trùng chỗ.` : '',
  ].filter(Boolean);
  return parts.length ? parts.join(' ') : null;
}

/** Bỏ "dòng căn cứ" của mọi câu. */
const noSource = <Q extends VideoQuestion>(quiz: Q[]): Q[] =>
  quiz.map((q) => {
    if (q.line === undefined || q.line === null) return q;
    const next = { ...q };
    delete next.line;
    return next;
  });

/** "Xoá Caption": Caption và CC mất; mốc, câu hỏi giữ (câu mất căn cứ). */
export function deleteCaption<D extends CaptionParts>(d: D): D {
  if (!d.script) return d;
  return { ...d, script: null, quiz: noSource(d.quiz) };
}

/** Phần đi theo tệp video. */
export interface VideoParts extends CaptionParts {
  cover: AudioImage | null;
  coverUrl: string | null;
}

/** Gỡ video hoặc đổi tệp: ảnh bìa, Caption, CC, mốc, quiz đi theo tệp cũ bị bỏ; kiểu quiz giữ nguyên. */
export function clearVideo<D extends VideoParts>(d: D): D {
  return { ...d, cover: null, coverUrl: null, script: null, cues: [], quiz: [] };
}

/** Có phần nào mất theo khi gỡ video, đổi tệp. */
export const hasVideoParts = (d: VideoParts) =>
  !!(d.cover || d.script || d.cues.length || d.quiz.length);

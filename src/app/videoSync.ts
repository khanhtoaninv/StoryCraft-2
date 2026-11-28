// Trạng thái chung của màn sửa Video (SPEC §11.7): vị trí phát và mốc đang chọn, dùng chung cho khối video, thẻ
// mốc và khung Script / Phụ đề CC nên ba nơi luôn đi cùng nhau. Có script có thời gian thì mốc chỉ đứng ở cuối
// câu; chưa có thì đặt tự do.
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { newId } from '../core/ids';
import {
  cueGroups,
  cueNear,
  MAX_CUES,
  nearestEnd,
  sentences,
  snapCue,
  sortCues,
  stepEnd,
} from '../core/videoKit';
import { toast } from '../ui/overlay';
import { ask } from './partsEdit';
import type { VideoDraft } from './VideoEditor';

const round = (t: number) => Math.round(t * 10) / 10;
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

export function useVideoSync(draft: VideoDraft, setDraft: Dispatch<SetStateAction<VideoDraft>>) {
  /** Thẻ video xem trước. */
  const video = useRef<HTMLVideoElement>(null);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<string | null>(null);

  const list = sentences(draft.script);
  const ends = list.map((s) => s.t1);
  const snapped = list.length > 0;
  const groups = cueGroups(draft);
  const length = Math.max(dur, ...draft.cues.map((c) => c.t), 0.1);
  const full = draft.cues.length >= MAX_CUES;

  const seek = (to: number) => {
    const el = video.current;
    const at = clamp(to, length);
    if (el) el.currentTime = at;
    setT(at);
  };
  const pause = () => video.current?.pause();
  /** Cuộn thẻ của mốc vào tầm nhìn. */
  const showCard = (cue: string) =>
    requestAnimationFrame(() =>
      document
        .querySelector(`[data-card="${cue}"]`)
        ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
    );
  /** Chọn một mốc: video tới đầu đoạn của mốc (chưa có câu thì tới chính mốc). */
  const select = (cue: string, scroll = false) => {
    const all = sortCues(draft.cues);
    const k = all.findIndex((c) => c.id === cue);
    if (k < 0) return;
    setSel(cue);
    pause();
    seek(snapped ? (k ? all[k - 1].t + 0.01 : 0) : all[k].t);
    if (scroll) showCard(cue);
  };
  /** Thêm mốc ở `at`; đã có mốc cách dưới 1 giây thì chọn mốc đó. */
  const addCue = (at: number) => {
    const near = cueNear(draft.cues, at);
    if (near) {
      setSel(near.id);
      showCard(near.id);
      toast(snapped ? 'Cuối câu này đã có mốc.' : 'Đã có mốc cách dưới 1 giây: chọn mốc đó.');
      return;
    }
    if (full) return;
    const cue = { id: newId('c'), t: at };
    setDraft((d) => ({ ...d, cues: sortCues([...d.cues, cue]) }));
    setSel(cue.id);
    showCard(cue.id);
  };
  const setCue = () => {
    const now = video.current?.currentTime ?? t;
    const at = snapped ? snapCue(list, now) : round(now);
    pause();
    addCue(at);
    seek(at);
  };
  /** Đặt mốc `id` vào `at`; false = chỗ đó đã có mốc khác. */
  const put = (id: string, at: number) => {
    if (
      cueNear(
        draft.cues.filter((c) => c.id !== id),
        at,
      )
    )
      return false;
    setDraft((d) => ({
      ...d,
      cues: sortCues(d.cues.map((c) => (c.id === id ? { ...c, t: at } : c))),
    }));
    setSel(id);
    seek(at);
    return true;
  };
  /** Kéo mốc tới gần `to`. */
  const drag = (id: string, to: number) =>
    put(id, snapped ? nearestEnd(ends, to) : round(clamp(to, length)));
  /** Chỗ mốc sẽ tới khi lùi / tiến một câu (chưa có câu: một giây); null = hết chỗ. */
  const stepTo = (t0: number, by: -1 | 1, free = 1) => {
    if (snapped) return stepEnd(ends, t0, by);
    const to = round(clamp(t0 + by * free, length));
    return to === t0 ? null : to;
  };
  const step = (id: string, by: -1 | 1, free?: number) => {
    const cue = draft.cues.find((c) => c.id === id);
    const to = cue && stepTo(cue.t, by, free);
    if (to === null || to === undefined) return;
    pause();
    if (!put(id, to)) toast(snapped ? 'Cuối câu đó đã có mốc.' : 'Chỗ đó đã có mốc.');
  };
  /** Thả mốc `id` vào cuối câu `at` (kéo ở khung Script). */
  const move = (id: string, at: number) => {
    const cue = draft.cues.find((c) => c.id === id);
    if (!cue || Math.abs(cue.t - at) < 0.05) return;
    if (!put(id, at)) toast('Cuối câu đó đã có mốc.');
  };
  const removeCue = async (id: string, no: number, count: number) => {
    const body = count
      ? `${count} câu của mốc không mất: đứng riêng ở đầu danh sách và không hiện khi dạy.`
      : 'Mốc chưa có câu.';
    if (!(await ask(`Xóa mốc ${no}?`, body, 'Xóa mốc'))) return;
    setDraft((d) => ({
      ...d,
      cues: d.cues.filter((c) => c.id !== id),
      quiz: d.quiz.map((q) => (q.cue === id ? { ...q, cue: undefined, pos: undefined } : q)),
    }));
    setSel(null);
  };
  /** Đồng hồ video chạy: đi qua mốc nào thì chọn mốc đó. */
  const tick = (now: number, running: boolean) => {
    if (running && draft.quizMode === 'cue') {
      const hit = draft.cues.find((c) => c.t > t && c.t <= now && now - t < 1);
      if (hit) {
        setSel(hit.id);
        showCard(hit.id);
      }
    }
    setT(now);
  };

  const play = {
    t,
    dur,
    setDur,
    playing,
    setPlaying,
    sel,
    setSel,
    ends,
    snapped,
    groups,
    length,
    full,
    seek,
    pause,
    select,
    addCue,
    setCue,
    drag,
    stepTo,
    step,
    move,
    removeCue,
    tick,
  };
  return [video, play] as const;
}
export type VideoPlay = ReturnType<typeof useVideoSync>[1];

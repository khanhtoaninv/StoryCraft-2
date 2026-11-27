// Mốc của Video ở màn sửa (SPEC §11.7): video đứng yên bên trái với thanh thời gian, Set Cue và icon số; thẻ mốc
// cuộn bên phải (màn hẹp xếp dọc). Mốc và thẻ đang chọn cùng viền; bấm bên này thì bên kia đi theo.
import {
  useRef,
  useState,
  type Dispatch,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type SetStateAction,
} from 'react';
import { newId } from '../core/ids';
import { cueGroups, cueNear, defaultPos, sortCues, type CuePos } from '../core/videoKit';
import { toast } from '../ui/overlay';
import { ask, clock } from './partsEdit';
import type { DraftVideoQuestion, VideoDraft } from './VideoEditor';

const round = (t: number) => Math.round(t * 10) / 10;
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Kéo quá chừng này (px) mới coi là dời mốc, không phải bấm. */
const DRAG_PX = 4;

export function VideoCueBoard({
  videoUrl,
  draft,
  setDraft,
  full,
  question,
  onAdd,
}: {
  videoUrl: string | null;
  draft: VideoDraft;
  setDraft: Dispatch<SetStateAction<VideoDraft>>;
  /** Đã đủ số mốc tối đa. */
  full: boolean;
  question: (q: DraftVideoQuestion, no: number) => ReactNode;
  onAdd: (cue: string) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const cards = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [ratio, setRatio] = useState(16 / 9);
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const drag = useRef<{ id: string; x: number; moved: boolean } | null>(null);

  const groups = cueGroups(draft);
  const loose = draft.quiz.filter((q) => !draft.cues.some((c) => c.id === q.cue));
  const chosen = groups.find((g) => g.cue.id === sel) ?? null;
  const length = Math.max(dur, ...draft.cues.map((c) => c.t), 0.1);

  const seek = (to: number) => {
    const el = video.current;
    const at = clamp(to, 0, length);
    if (el) el.currentTime = at;
    setT(at);
  };
  /** Chọn một mốc: video, thanh thời gian tới mốc; cuộn tới thẻ khi chọn từ thanh thời gian. */
  const select = (cue: string, at: number, scroll: boolean) => {
    setSel(cue);
    video.current?.pause();
    seek(at);
    if (scroll)
      requestAnimationFrame(() =>
        cards.current
          ?.querySelector(`[data-cue="${cue}"]`)
          ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      );
  };
  const setCue = () => {
    const at = round(video.current?.currentTime ?? t);
    const near = cueNear(draft.cues, at);
    if (near) {
      select(near.id, near.t, true);
      toast('Đã có mốc cách dưới 1 giây: chọn mốc đó.');
      return;
    }
    const cue = { id: newId('c'), t: at };
    setDraft((d) => ({ ...d, cues: sortCues([...d.cues, cue]) }));
    select(cue.id, at, true);
  };
  /** Dời mốc; không cho chồng lên mốc khác (cách dưới 1 giây). */
  const move = (id: string, to: number) => {
    const at = round(clamp(to, 0, length));
    if (
      cueNear(
        draft.cues.filter((c) => c.id !== id),
        at,
      )
    )
      return;
    setDraft((d) => ({
      ...d,
      cues: sortCues(d.cues.map((c) => (c.id === id ? { ...c, t: at } : c))),
    }));
    seek(at);
  };
  const removeCue = async (id: string, no: number, count: number) => {
    const body = count
      ? `${count} câu của mốc không mất: chuyển vào "Chưa chọn mốc" và không hiện khi dạy.`
      : 'Mốc chưa có câu.';
    if (!(await ask(`Xóa mốc ${no}?`, body, 'Xóa mốc'))) return;
    setDraft((d) => ({
      ...d,
      cues: d.cues.filter((c) => c.id !== id),
      quiz: d.quiz.map((q) => (q.cue === id ? { ...q, cue: undefined, pos: undefined } : q)),
    }));
    setSel(null);
  };

  const timeAt = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    return ((x - r.left) / Math.max(1, r.width)) * length;
  };
  const markerDown = (e: PointerEvent, id: string) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id, x: e.clientX, moved: false };
  };
  const markerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || (!d.moved && Math.abs(e.clientX - d.x) < DRAG_PX)) return;
    d.moved = true;
    setSel(d.id);
    move(d.id, timeAt(e.clientX));
  };

  // ----- Icon số trên video (mốc từ 2 câu) -----
  const place = (qid: string, pos: CuePos) =>
    setDraft((d) => ({
      ...d,
      quiz: d.quiz.map((q) =>
        q.id === qid
          ? {
              ...q,
              pos: {
                x: Math.round(clamp(pos.x, 0, 100) * 10) / 10,
                y: Math.round(clamp(pos.y, 0, 100) * 10) / 10,
              },
            }
          : q,
      ),
    }));
  const iconMove = (e: PointerEvent<HTMLButtonElement>, qid: string) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = stage.current!.getBoundingClientRect();
    place(qid, {
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
    });
  };
  const iconKey = (e: KeyboardEvent, qid: string, pos: CuePos) => {
    const step = e.shiftKey ? 10 : 2;
    const by: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const d = by[e.key];
    if (!d) return;
    e.preventDefault();
    place(qid, { x: pos.x + d[0], y: pos.y + d[1] });
  };

  return (
    <div className="vid-board" data-testid="video-cue-board">
      <div className="vid-board__player">
        <div className="vid-stage" ref={stage} style={{ aspectRatio: String(ratio) }}>
          {videoUrl && (
            <video
              ref={video}
              src={videoUrl}
              preload="metadata"
              playsInline
              data-testid="video-preview"
              onLoadedMetadata={(e) => {
                const el = e.currentTarget;
                if (Number.isFinite(el.duration)) setDur(el.duration);
                if (el.videoHeight) setRatio(el.videoWidth / el.videoHeight);
              }}
              onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
            />
          )}
          {chosen &&
            chosen.questions.length > 1 &&
            chosen.questions.map((q, k) => {
              const pos = q.pos ?? defaultPos(k, chosen.questions.length);
              return (
                <button
                  key={q.id}
                  type="button"
                  className="vid-icon"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  aria-label={`Icon câu ${k + 1}: kéo hoặc dùng phím mũi tên`}
                  data-testid={`video-pos-${k + 1}`}
                  onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                  onPointerMove={(e) => iconMove(e, q.id)}
                  onKeyDown={(e) => iconKey(e, q.id, pos)}
                >
                  {k + 1}
                </button>
              );
            })}
        </div>
        <div className="vid-time" ref={track}>
          <input
            type="range"
            className="vid-time__range"
            aria-label="Thời gian video"
            min={0}
            max={length}
            step={0.1}
            value={Math.min(t, length)}
            data-testid="video-seek"
            onChange={(e) => seek(Number(e.target.value))}
          />
          {groups.map((g) => (
            <span
              key={g.cue.id}
              className="vid-mark"
              data-on={g.cue.id === sel ? '1' : undefined}
              style={{ left: `${(g.cue.t / length) * 100}%` }}
            >
              <button
                type="button"
                className="vid-mark__no"
                aria-label={`Mốc ${g.no} (${clock(g.cue.t)}): kéo hoặc dùng phím mũi tên để dời`}
                aria-pressed={g.cue.id === sel}
                data-testid={`video-mark-${g.no}`}
                onPointerDown={(e) => markerDown(e, g.cue.id)}
                onPointerMove={markerMove}
                onPointerUp={() => {
                  if (drag.current && !drag.current.moved) select(g.cue.id, g.cue.t, true);
                  drag.current = null;
                }}
                // Bấm bằng bàn phím (không có sự kiện con trỏ).
                onClick={(e) => e.detail === 0 && select(g.cue.id, g.cue.t, true)}
                onKeyDown={(e) => {
                  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                  e.preventDefault();
                  setSel(g.cue.id);
                  move(g.cue.id, g.cue.t + (e.key === 'ArrowLeft' ? -0.5 : 0.5));
                }}
              >
                {g.no}
              </button>
              <button
                type="button"
                className="vid-mark__del"
                aria-label={`Xóa mốc ${g.no}`}
                title={`Xóa mốc ${g.no}`}
                data-testid={`video-mark-del-${g.no}`}
                onClick={() => void removeCue(g.cue.id, g.no, g.questions.length)}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!videoUrl}
            data-testid="video-play"
            onClick={() => {
              const el = video.current;
              if (!el) return;
              if (el.paused) void el.play().catch(() => undefined);
              else el.pause();
            }}
          >
            {playing ? 'Tạm dừng' : 'Phát'}
          </button>
          <span className="aud-time" data-testid="video-clock">
            {clock(t)} / {clock(dur)}
          </span>
          <span className="aud-grow" />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="video-back"
            onClick={() => seek((video.current?.currentTime ?? t) - 1)}
          >
            −1s
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!videoUrl || full}
            data-testid="video-set-cue"
            onClick={setCue}
          >
            Set Cue
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid="video-forward"
            onClick={() => seek((video.current?.currentTime ?? t) + 1)}
          >
            +1s
          </button>
        </p>
      </div>
      <div className="vid-board__cards" ref={cards}>
        {!groups.length && !loose.length && (
          <p className="acc-muted">
            Chưa có mốc. Kéo thanh thời gian tới chỗ muốn dừng rồi bấm "Set Cue", hoặc bấm "Gen
            Quiz".
          </p>
        )}
        {loose.length > 0 && (
          <section className="vid-card vid-card--loose" data-testid="video-loose">
            <h4>Chưa chọn mốc</h4>
            <p className="acc-muted">Các câu này không hiện khi dạy. Chọn mốc cho từng câu.</p>
            <ol className="aud-quiz">{loose.map((q, i) => question(q, i + 1))}</ol>
          </section>
        )}
        {groups.map((g) => (
          <section
            key={g.cue.id}
            className="vid-card"
            data-cue={g.cue.id}
            data-on={g.cue.id === sel ? '1' : undefined}
            data-testid={`video-card-${g.no}`}
            // Bấm hoặc đưa tiêu điểm vào thẻ thì video tới mốc.
            onPointerDown={() => g.cue.id !== sel && select(g.cue.id, g.cue.t, false)}
            onFocus={() => g.cue.id !== sel && select(g.cue.id, g.cue.t, false)}
          >
            <h4>
              <button
                type="button"
                className="vid-card__title"
                onClick={() => select(g.cue.id, g.cue.t, false)}
              >
                Mốc {g.no} · {clock(g.cue.t)}
              </button>
            </h4>
            <ol className="aud-quiz">{g.questions.map((q, i) => question(q, i + 1))}</ol>
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid={`video-card-add-${g.no}`}
                onClick={() => onAdd(g.cue.id)}
              >
                + Thêm câu
              </button>
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}

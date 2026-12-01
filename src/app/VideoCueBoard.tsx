// Mốc của Video ở màn sửa (SPEC §11.7): khối video với thanh thời gian, Set Cue và icon số; thẻ mốc nằm dưới.
// Mốc và thẻ đang chọn cùng viền; bấm bên này thì bên kia đi theo.
import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  type SetStateAction,
  type Dispatch,
} from 'react';
import { defaultPos, lineText, type CuePos, type VideoQuestion } from '../core/videoKit';
import { IconButton } from '../ui/IconButton';
import { clock } from './partsEdit';
import type { VideoDraft } from './videoDraft';
import type { VideoPlay } from './videoSync';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Kéo quá chừng này (px) mới coi là dời mốc, không phải bấm. */
const DRAG_PX = 4;
/** Số chữ cuối của đoạn script hiện trên thẻ mốc. */
const EXCERPT = 110;

export function VideoPlayerBox({
  videoRef,
  videoUrl,
  draft,
  setDraft,
  play,
  loading,
  idle,
  onPick,
  onRemove,
}: {
  /** Đang tải tệp video lên. */
  loading: boolean;
  /** Không có việc nào đang chạy. */
  idle: boolean;
  onPick: () => void;
  onRemove: () => void;
  videoRef: RefObject<HTMLVideoElement | null>;
  videoUrl: string | null;
  draft: VideoDraft;
  setDraft: Dispatch<SetStateAction<VideoDraft>>;
  play: VideoPlay;
}) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [ratio, setRatio] = useState(16 / 9);
  const dragging = useRef<{ id: string; x: number; moved: boolean } | null>(null);
  const { t, length, sel } = play;
  const cueMode = draft.quizMode === 'cue';
  const chosen = cueMode ? (play.groups.find((g) => g.cue.id === sel) ?? null) : null;
  const left = (at: number) => `${(at / length) * 100}%`;

  const timeAt = (x: number) => {
    const r = track.current!.getBoundingClientRect();
    return ((x - r.left) / Math.max(1, r.width)) * length;
  };
  const markerDown = (e: PointerEvent, id: string) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = { id, x: e.clientX, moved: false };
  };
  const markerMove = (e: PointerEvent) => {
    const d = dragging.current;
    if (!d || (!d.moved && Math.abs(e.clientX - d.x) < DRAG_PX)) return;
    d.moved = true;
    play.pause();
    play.drag(d.id, timeAt(e.clientX));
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

  if (!videoUrl)
    return (
      <div className="vid-panel" data-testid="video-player">
        <p>
          Tệp video: <span className="acc-muted">chưa có</span>
        </p>
        <div className="vid-stage vid-stage--empty">
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!idle}
            data-testid="video-upload"
            onClick={onPick}
          >
            {loading ? 'Đang tải…' : 'Tải video lên'}
          </button>
        </div>
      </div>
    );

  return (
    <div className="vid-panel vid-player" data-testid="video-player">
      <div className="acc-row">
        <span className="vid-filename aud-grow">
          <span>
            Tệp video: <b data-testid="video-file-name">{draft.file?.name}</b>
          </span>
          <IconButton
            icon="close"
            label="Gỡ video"
            className="vid-del"
            disabled={!idle}
            data-testid="video-remove"
            onClick={onRemove}
          />
        </span>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="video-replace"
          onClick={onPick}
        >
          {loading ? 'Đang tải…' : 'Đổi tệp'}
        </button>
      </div>
      <div
        className="vid-stage"
        ref={stage}
        style={{ aspectRatio: String(ratio), '--vid-ratio': ratio } as CSSProperties}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          poster={draft.cover ? (draft.coverUrl ?? undefined) : undefined}
          preload="metadata"
          playsInline
          data-testid="video-preview"
          onLoadedMetadata={(e) => {
            const el = e.currentTarget;
            if (Number.isFinite(el.duration)) play.setDur(el.duration);
            if (el.videoHeight) setRatio(el.videoWidth / el.videoHeight);
          }}
          onTimeUpdate={(e) => play.tick(e.currentTarget.currentTime, !e.currentTarget.paused)}
          onPlay={() => play.setPlaying(true)}
          onPause={() => play.setPlaying(false)}
        />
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
      <div className="vid-bar">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          data-testid="video-play"
          onClick={() => {
            const el = videoRef.current;
            if (!el) return;
            if (el.paused) void el.play().catch(() => undefined);
            else el.pause();
          }}
        >
          {play.playing ? 'Tạm dừng' : 'Phát'}
        </button>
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
            onChange={(e) => play.seek(Number(e.target.value))}
          />
          {play.ends.map((end, i) => (
            <i key={i} className="vid-tick" aria-hidden="true" style={{ left: left(end) }} />
          ))}
          {cueMode &&
            play.groups.map((g) => (
              <span
                key={g.cue.id}
                className="vid-markbox"
                style={{ left: left(g.cue.t) }}
                data-on={g.cue.id === sel ? '1' : undefined}
              >
                <button
                  type="button"
                  className="vid-mark"
                  data-on={g.cue.id === sel ? '1' : undefined}
                  aria-label={`Mốc ${g.no} (${clock(g.cue.t)}): kéo hoặc dùng phím mũi tên để dời`}
                  aria-pressed={g.cue.id === sel}
                  data-testid={`video-mark-${g.no}`}
                  onPointerDown={(e) => markerDown(e, g.cue.id)}
                  onPointerMove={markerMove}
                  onPointerUp={() => {
                    if (dragging.current && !dragging.current.moved) play.select(g.cue.id, true);
                    dragging.current = null;
                  }}
                  // Bấm bằng bàn phím (không có sự kiện con trỏ).
                  onClick={(e) => e.detail === 0 && play.select(g.cue.id, true)}
                  onKeyDown={(e) => {
                    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                    e.preventDefault();
                    play.step(g.cue.id, e.key === 'ArrowLeft' ? -1 : 1, 0.5);
                  }}
                >
                  {g.no}
                </button>
                <button
                  type="button"
                  className="vid-mark-x"
                  aria-label={`Xóa mốc ${g.no} trên thanh thời gian`}
                  title={`Xóa mốc ${g.no}`}
                  data-testid={`video-mark-x-${g.no}`}
                  onClick={() => void play.removeCue(g.cue.id, g.no, g.questions.length)}
                >
                  ×
                </button>
              </span>
            ))}
        </div>
        <span className="aud-time" data-testid="video-clock">
          {clock(t)} / {clock(play.dur)}
        </span>
      </div>
      {cueMode && (
        <p className="acc-row">
          <span className="acc-muted">
            {play.snapped
              ? 'Mốc luôn nằm ở cuối câu.'
              : 'Chưa có Caption có thời gian: mốc đặt tại chỗ đang dừng.'}
          </span>
          <span className="aud-grow" />
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={play.full}
            data-testid="video-set-cue"
            onClick={play.setCue}
          >
            Set Cue
          </button>
        </p>
      )}
    </div>
  );
}

export function VideoCueCards({
  draft,
  play,
  question,
  onAdd,
}: {
  draft: VideoDraft;
  play: VideoPlay;
  /** `loose`: câu chưa có mốc. */
  question: (q: VideoQuestion, no: number, loose?: boolean) => ReactNode;
  onAdd: (cue: string) => void;
}) {
  const { groups, sel, snapped } = play;
  const loose = draft.quiz.filter((q) => !draft.cues.some((c) => c.id === q.cue));
  const lines = draft.script?.lines ?? [];
  /** Phần cuối của đoạn script từ mốc trước tới mốc này. */
  const excerpt = (from: number, to: number) => {
    const text = lines
      .filter((l) => l.t1 > l.t0 && l.t0 + 0.05 >= from && l.t0 + 0.05 < to)
      .map((l) => lineText(l.html))
      .join(' ');
    return text.length > EXCERPT ? `… ${text.slice(-EXCERPT)}` : text;
  };
  return (
    <div className="vid-cards" data-testid="video-cue-board">
      {!groups.length && !loose.length && (
        <p className="acc-muted">Chưa có mốc. Bấm "Set Cue" hoặc "Gen Quiz".</p>
      )}
      {loose.length > 0 && (
        <ol className="aud-quiz vid-loose" data-testid="video-loose">
          {loose.map((q, i) => question(q, i + 1, true))}
        </ol>
      )}
      {groups.map((g, i) => {
        const on = g.cue.id === sel;
        const text = excerpt(i ? groups[i - 1].cue.t : 0, g.cue.t);
        const move = (by: -1 | 1, name: string, tid: string) => (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={play.stepTo(g.cue.t, by) === null}
            aria-label={`${name} của mốc ${g.no}`}
            data-testid={`video-card-${tid}-${g.no}`}
            onClick={() => play.step(g.cue.id, by)}
          >
            {name}
          </button>
        );
        return (
          <section
            key={g.cue.id}
            className="vid-card"
            data-card={g.cue.id}
            data-on={on ? '1' : undefined}
            data-testid={`video-card-${g.no}`}
            // Bấm vào nền thẻ thì video tới đầu đoạn; vào ô nhập, nút thì chỉ chọn mốc.
            onClick={(e) => {
              if (!(e.target as Element).closest('input, select, label, button'))
                play.select(g.cue.id);
            }}
            onFocus={(e) => {
              if ((e.target as Element).matches('input, select')) play.setSel(g.cue.id);
            }}
          >
            <div className="acc-row vid-card__head">
              <button
                type="button"
                className="vid-card__title"
                onClick={() => play.select(g.cue.id)}
              >
                Mốc {g.no} · {clock(g.cue.t)}
              </button>
              <span className="aud-grow" />
              {move(-1, snapped ? '‹ Câu trước' : '−1s', 'prev')}
              {move(1, snapped ? 'Câu sau ›' : '+1s', 'next')}
              <IconButton
                icon="trash"
                className="vid-del"
                label={`Xóa mốc ${g.no}`}
                data-testid={`video-mark-del-${g.no}`}
                onClick={() => void play.removeCue(g.cue.id, g.no, g.questions.length)}
              />
            </div>
            {text && (
              <p className="acc-muted" data-testid={`video-card-text-${g.no}`}>
                {text}
              </p>
            )}
            <ol className="aud-quiz">{g.questions.map((q, k) => question(q, k + 1))}</ol>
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
        );
      })}
    </div>
  );
}

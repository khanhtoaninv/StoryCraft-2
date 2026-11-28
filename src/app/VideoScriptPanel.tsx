// Khung Script / Phụ đề CC bên phải màn sửa Video (SPEC §11.7, §12.4): tạo script, sửa chữ, nối hai chiều với
// thanh thời gian (video chạy thì dòng đang nói sáng lên; chọn dòng thì video tới đầu dòng). Ở Quiz trên video,
// các dòng gom theo mốc và đặt mốc ngay cuối câu.
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { alignPasted } from '../core/audioKit';
import type { LibApi, VideoView } from '../core/serverLib';
import {
  brokenLines,
  lineTokens,
  mergeBreaks,
  mergeSentences,
  splitBreaks,
  withBreaks,
  type VideoLine,
  type VideoScript,
} from '../core/videoKit';
import { activeLine, isTimed, mergeLines, splitLine } from '../lecture/script';
import { toast } from '../ui/overlay';
import { useCueDrag } from './cueDrag';
import { Tabs } from './OpsKit';
import {
  ask,
  clock,
  Running,
  ScriptLinesEdit,
  ScriptMaker,
  type LineGroup,
  type useService,
} from './partsEdit';
import { useCaptionChunks } from './VideoCaptions';
import type { VideoDraft } from './VideoEditor';
import { videoScript } from './videoAudio';
import type { VideoPlay } from './videoSync';

/** Ngắt một câu ở thẻ Script: phụ đề ngắt theo, hai nửa giữ chỗ ngắt cũ. */
const splitVideoLine = (
  l: VideoLine,
  before: string,
  after: string,
  words: VideoScript['words'],
): [VideoLine, VideoLine] => {
  const [a, b] = splitLine(l, before, after, words);
  const [ca, cb] = splitBreaks(l, lineTokens(before).length);
  return [withBreaks(a, ca), withBreaks(b, cb)];
};
const mergeVideoLines = (a: VideoLine, b: VideoLine): VideoLine =>
  withBreaks(mergeLines(a, b), mergeBreaks(a, b));

/** Cuộn trong khung `box` cho thấy `el` (không cuộn cả trang). */
function reveal(box: HTMLElement | null, el: Element | null | undefined) {
  if (!box || !el) return;
  const b = box.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - 8;
}

type Service = ReturnType<typeof useService<'file' | 'cover' | 'script' | 'quiz'>>;

export function VideoScriptPanel({
  lib,
  id,
  view,
  videoUrl,
  draft,
  setDraft,
  ready,
  service,
  play,
}: {
  lib: LibApi;
  id: string;
  /** Bản đã lưu. */
  view: VideoView;
  videoUrl: string | null;
  draft: VideoDraft;
  setDraft: Dispatch<SetStateAction<VideoDraft>>;
  /** Dịch vụ đã cài khóa. */
  ready: boolean;
  service: Service;
  play: VideoPlay;
}) {
  const { busy, call, cancel } = service;
  const [paste, setPaste] = useState<string | null>(null);
  const [tab, setTab] = useState<'script' | 'cc'>('script');
  const [step, setStep] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const script = draft.script;
  const lines = script?.lines ?? [];
  const idle = busy === null;
  const patch = (p: Partial<VideoDraft>) => setDraft((d) => ({ ...d, ...p }));
  const setLines = (next: VideoLine[]) => script && patch({ script: { ...script, lines: next } });

  const makeScript = async (mode: 'auto' | 'paste') => {
    if (
      script &&
      !(await ask('Tạo lại script?', 'Script đang soạn được thay bằng bản mới.', 'Tạo lại'))
    )
      return;
    call(
      'script',
      async (signal) => {
        setStep('Đang tách tiếng…');
        let video: Blob | null = draft.source;
        if (!video) {
          const res = await fetch(view.video.url, { signal });
          if (!res.ok) throw new Error('Không tải được tệp video. Thử lại.');
          video = await res.blob();
        }
        const heard = await videoScript(
          video,
          (chunk) => lib.transcribe(id, chunk, signal),
          signal,
          (i, n) => setStep(n > 1 ? `Đang tạo script (đoạn ${i + 1}/${n})…` : 'Đang tạo script…'),
        );
        // Script tự động: mỗi dòng một câu trọn. Chữ dán giữ cách xuống dòng của người dán.
        if (mode === 'auto') return mergeSentences(heard).script;
        // Không có thời gian từng từ thì lấy dòng của dịch vụ làm mốc.
        const words =
          heard.words ??
          heard.lines.flatMap((l) => {
            const parts = l.html.split(/\s+/).filter(Boolean);
            const each = (l.t1 - l.t0) / Math.max(1, parts.length);
            return parts.map((w, i) => ({ w, t0: l.t0 + each * i, t1: l.t0 + each * (i + 1) }));
          });
        return alignPasted(paste ?? '', words, heard.lines[heard.lines.length - 1].t1);
      },
      (made) => {
        patch({ script: made });
        setPaste(null);
        toast('Đã tạo script. Xem lại rồi bấm "Lưu".');
      },
    );
  };
  /** "Ghép thành câu": câu hỏi giữ đúng dòng làm căn cứ. */
  const merge = () => {
    setDraft((d) => {
      if (!d.script) return d;
      const made = mergeSentences(d.script);
      return {
        ...d,
        script: made.script,
        quiz: d.quiz.map((q) =>
          q.line === null || q.line === undefined ? q : { ...q, line: made.at[q.line] ?? null },
        ),
      };
    });
    toast('Đã ghép thành câu trọn. Xem lại rồi bấm "Lưu".');
  };

  // ----- Nối với video -----
  const timed = lines.some(isTimed);
  const now = activeLine(lines, play.t + 0.001);
  const cueMode = draft.quizMode === 'cue' && timed;
  const cues = play.groups;
  /** Nhóm (mốc) của một dòng: mốc đầu tiên nằm sau chỗ dòng bắt đầu. */
  const groupOf = (l: VideoLine) => cues.findIndex((g) => g.cue.t > l.t0 + 0.05);
  const pick = (i: number, jump: boolean) => {
    const l = lines[i];
    if (!l || !isTimed(l)) return;
    if (jump || play.t < l.t0 || play.t >= l.t1) {
      play.pause();
      play.seek(l.t0 + 0.01);
    }
    if (cueMode) play.setSel(cues[groupOf(l)]?.cue.id ?? null);
  };
  const chunks = useCaptionChunks(lines, setLines, (i) => pick(i, false));
  const cueDrag = useCueDrag(box, lines, play.ends, play.pause, play.move);

  // Video chạy tới dòng khác thì cuộn theo (đang gõ trong khung thì để yên).
  useEffect(() => {
    if (box.current?.contains(document.activeElement)) return;
    reveal(box.current, box.current?.querySelector(`[data-row="${now}"]`));
  }, [now]);
  useEffect(() => {
    if (!play.sel || box.current?.contains(document.activeElement)) return;
    reveal(box.current, box.current?.querySelector(`[data-group="${play.sel}"]`));
  }, [play.sel]);

  let groups: LineGroup[] | undefined;
  if (cueMode) {
    const of = lines.map(groupOf);
    const rows = (k: number) => lines.map((_, i) => i).filter((i) => of[i] === k);
    groups = cues.map((g, k) => ({
      key: g.cue.id,
      on: g.cue.id === play.sel,
      lines: rows(k),
      head: (
        <button
          type="button"
          className="vid-group__head"
          data-testid={`video-group-${g.no}`}
          onClick={() => play.select(g.cue.id, true)}
        >
          <span>Mốc {g.no}</span>
          <span>
            {g.questions.length} câu hỏi · dừng ở {clock(g.cue.t)}
          </span>
        </button>
      ),
    }));
    const rest = rows(-1);
    if (rest.length)
      groups.push({
        key: 'rest',
        free: true,
        lines: rest,
        head: <p className="vid-group__head">{cues.length ? 'Sau mốc cuối' : 'Chưa có mốc'}</p>,
      });
  }

  /** Cuối dòng: mốc của dòng, hoặc nút đặt mốc khi dòng kết thúc một câu. */
  const cueEnd = (i: number) => {
    const l = lines[i];
    if (!isTimed(l)) return <span className="vid-end" />;
    const here = cues.filter((g) => g.cue.t > l.t0 + 0.05 && g.cue.t <= l.t1 + 0.05);
    if (here.length)
      return (
        <span className="vid-end">
          {here.map((g) => (
            <span
              key={g.cue.id}
              className="vid-chipset"
              data-dragging={cueDrag.dragging === g.cue.id ? '1' : undefined}
            >
              <button
                type="button"
                className="vid-chip vid-chip--drag"
                title="Kéo sang câu khác để chuyển mốc"
                data-testid={`video-line-mark-${g.no}`}
                {...cueDrag.handle(g.cue.id, () => play.select(g.cue.id, true))}
              >
                ◆ Mốc {g.no}
              </button>
              <button
                type="button"
                className="vid-chip vid-chip--x"
                aria-label={`Xóa mốc ${g.no} ở script`}
                title={`Xóa mốc ${g.no}`}
                data-testid={`video-line-mark-x-${g.no}`}
                onClick={() => void play.removeCue(g.cue.id, g.no, g.questions.length)}
              >
                ✕
              </button>
            </span>
          ))}
        </span>
      );
    const closes = play.ends.some((t) => Math.abs(t - l.t1) < 0.05);
    return (
      <span className="vid-end">
        {closes && !play.full && (
          <button
            type="button"
            className="vid-chip vid-chip--add"
            aria-label={`Đặt mốc ở cuối dòng ${i + 1}`}
            data-testid="video-line-cue"
            onClick={() => play.addCue(l.t1)}
          >
            + Mốc
          </button>
        )}
      </span>
    );
  };

  const maker = (
    <ScriptMaker
      tid="video"
      names={script ? ['Tạo lại từ video', 'Dán script'] : undefined}
      disabled={!idle || !ready || !videoUrl}
      paste={paste}
      setPaste={setPaste}
      onMake={(mode) => void makeScript(mode)}
      running={busy === 'script' && <Running tid="video" text={step} onCancel={cancel} />}
      pasteLabel="Chữ của video (mỗi dòng một dòng script)"
    />
  );
  const broken = brokenLines(lines);

  return (
    <section
      className="vid-panel vid-script"
      aria-label="Script và phụ đề"
      // Có script: khung cao bằng phần cửa sổ còn lại; đang dán: ô dán chiếm chỗ danh sách.
      data-full={script ? '1' : undefined}
      data-pasting={paste !== null ? '1' : undefined}
    >
      {script ? (
        <Tabs
          label="Kiểu xem script"
          items={[
            { id: 'script', label: 'Script' },
            { id: 'cc', label: 'Phụ đề CC' },
          ]}
          value={tab}
          onChange={(v) => setTab(v as 'script' | 'cc')}
        />
      ) : (
        <h3 className="acc-h3">Script</h3>
      )}
      {view.services && !ready && (
        <p className="acc-muted" data-testid="video-no-stt">
          Admin chưa nhập khóa dịch vụ nên chưa tạo script, gợi ý câu hỏi được.
        </p>
      )}
      {maker}
      {!script && (
        <p className="acc-muted">Video chưa có script. Có script thì mốc tự đặt ở cuối câu.</p>
      )}
      {script && paste === null && (
        <>
          {broken > 0 && (
            <p className="vid-banner">
              <span>{broken} dòng đang ngắt giữa câu.</span>
              <button
                type="button"
                className="ui-btn ui-btn--line"
                data-testid="video-merge"
                onClick={merge}
              >
                Ghép thành câu
              </button>
            </p>
          )}
          <div
            className="vid-script__list"
            ref={box}
            data-dragging={cueDrag.dragging ? '1' : undefined}
          >
            <ScriptLinesEdit
              tid="video"
              listId={tab === 'cc' ? 'video-captions' : undefined}
              lines={lines}
              multiline
              body={tab === 'cc' ? chunks : undefined}
              after={cueMode ? cueEnd : undefined}
              groups={groups}
              now={timed ? now : undefined}
              drop={cueDrag.over ?? undefined}
              onPick={timed ? pick : undefined}
              onChange={setLines}
              split={(l, a, b) => splitVideoLine(l, a, b, script.words)}
              merge={mergeVideoLines}
              // Sửa chữ một câu thì chia lại phụ đề của câu đó.
              edit={(l, html) => withBreaks({ ...l, html }, undefined)}
            />
          </div>
          <p className="acc-muted">
            {tab === 'script'
              ? 'Enter ngắt câu tại con trỏ, Backspace ở đầu câu gộp với câu trên. Chữ trong [ ] được che khi dạy.'
              : 'Mỗi ô là một cụm phụ đề. Enter ngắt cụm, Backspace ở đầu ô nối với cụm trước trong cùng câu.'}
          </p>
        </>
      )}
    </section>
  );
}

// Phần soạn của mục Video ở màn sửa (SPEC §11.7, §12.4): tệp video, ảnh bìa, script, phụ đề CC và quiz; đều tùy
// chọn, chỉ tải / tạo khi người dùng bấm. Mọi thay đổi nằm trong bản nháp của màn sửa, một nút "Lưu" ghi tất cả.
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { alignPasted, type AudioImage } from '../core/audioKit';
import type { LibApi, VideoView } from '../core/serverLib';
import {
  emptyVideo,
  lineTokens,
  mergeBreaks,
  splitBreaks,
  withBreaks,
  type VideoInteractive,
  type VideoLine,
  type VideoQuestion,
  type VideoScript,
} from '../core/videoKit';
import { mergeLines, splitLine } from '../lecture/script';
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { ACCEPT, kindOfFile, uploadBlob } from './libUpload';
import { Card, Tabs } from './OpsKit';
import { ask, Running, ScriptLinesEdit, ScriptMaker, useService } from './partsEdit';
import { guard } from './resourceActions';
import { VideoCaptions } from './VideoCaptions';
import { VideoQuizEditor } from './VideoQuizEditor';
import { videoScript } from './videoAudio';

/** Câu đang soạn: `draft` = câu AI gợi ý chưa lưu. */
export type DraftVideoQuestion = VideoQuestion & { draft?: boolean };
type FileInfo = Awaited<ReturnType<typeof uploadBlob>>;
/** Bản nháp của màn sửa. `file`: video mới đã tải lên, chưa gắn vào mục; `source` là tệp đó trên máy. */
export type VideoDraft = Omit<VideoInteractive, 'v' | 'cover' | 'script' | 'cues' | 'quiz'> & {
  file: FileInfo | null;
  source: File | null;
  cover: AudioImage | null;
  /** Ảnh bìa để xem trước (đường của máy chủ, hoặc ảnh vừa chọn). */
  coverUrl: string | null;
  script: VideoScript | null;
  cues: NonNullable<VideoInteractive['cues']>;
  quiz: DraftVideoQuestion[];
};

export const videoDraft = (v: VideoView): VideoDraft => ({
  file: null,
  source: null,
  cover: v.data.cover ?? null,
  coverUrl: v.imageUrl,
  script: v.data.script ?? null,
  quizMode: v.data.quizMode,
  qtype: v.data.qtype,
  cues: v.data.cues ?? [],
  quiz: v.data.quiz ?? [],
});

/** Phần tương tác sẽ ghi (bỏ cờ nháp, bỏ phần trống). */
export function videoData(d: VideoDraft): VideoInteractive {
  const out: VideoInteractive = { ...emptyVideo(), quizMode: d.quizMode, qtype: d.qtype };
  if (d.cover) out.cover = d.cover;
  if (d.script?.lines.some((l) => l.html.trim())) out.script = d.script;
  if (d.cues.length) out.cues = d.cues;
  if (d.quiz.length)
    out.quiz = d.quiz.map((q) => {
      const x: DraftVideoQuestion = { ...q };
      delete x.draft;
      return x;
    });
  return out;
}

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

export function VideoEditor({
  lib,
  id,
  view,
  draft,
  setDraft,
}: {
  lib: LibApi;
  id: string;
  /** Bản đã lưu. */
  view: VideoView;
  draft: VideoDraft;
  setDraft: Dispatch<SetStateAction<VideoDraft>>;
}) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const { busy, setBusy, call, cancel } = useService<'file' | 'cover' | 'script' | 'quiz'>(user);
  const [paste, setPaste] = useState<string | null>(null);
  const [tab, setTab] = useState<'script' | 'cc'>('script');
  const [step, setStep] = useState('');
  const videoInput = useRef<HTMLInputElement>(null);
  const coverInput = useRef<HTMLInputElement>(null);

  // Video xem trước: tệp vừa chọn (trên máy) hoặc tệp đã lưu.
  const [local, setLocal] = useState<string | null>(null);
  useEffect(() => {
    if (!draft.source) return;
    const url = URL.createObjectURL(draft.source);
    // Địa chỉ tạm sống cùng tệp đang chọn.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocal(url);
    return () => URL.revokeObjectURL(url);
  }, [draft.source]);
  const videoUrl = draft.source ? local : view.video.url;

  const ready = !!view.services?.ready;
  const script = draft.script;
  const lines = script?.lines ?? [];
  const idle = busy === null;
  const patch = (p: Partial<VideoDraft>) => setDraft((d) => ({ ...d, ...p }));

  // ----- Tệp video, ảnh bìa -----
  const replaceVideo = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'video') throw new Error('Chọn tệp video (MP4, WebM, MOV).');
      if (
        (draft.cover || draft.script || draft.quiz.length || draft.cues.length) &&
        !(await ask(
          'Đổi tệp video?',
          'Ảnh bìa tải lên, script, phụ đề, mốc và quiz đi theo tệp cũ sẽ bị xóa hết khi bấm "Lưu".',
          'Đổi tệp và xóa',
        ))
      )
        return;
      setBusy('file');
      try {
        const file = await uploadBlob(lib, f);
        setDraft((d) => ({
          file,
          source: f,
          cover: null,
          coverUrl: null,
          script: null,
          quizMode: d.quizMode,
          qtype: 'one',
          cues: [],
          quiz: [],
        }));
        setPaste(null);
      } finally {
        setBusy(null);
      }
    });
  const pickCover = (f: File) =>
    void guard(async () => {
      if (kindOfFile(f) !== 'image') throw new Error('Chỉ nhận ảnh PNG, JPG, GIF, WebP.');
      setBusy('cover');
      try {
        const cover = await uploadBlob(lib, f);
        patch({ cover, coverUrl: URL.createObjectURL(f) });
      } finally {
        setBusy(null);
      }
    });
  const firstFrame = async () => {
    if (!draft.cover) return;
    if (await ask('Bỏ ảnh bìa tải lên?', 'Ảnh bìa về khung hình đầu của video.', 'Bỏ ảnh'))
      patch({ cover: null, coverUrl: null });
  };

  // ----- Script -----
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
        if (mode === 'auto') return heard;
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
  const removeScript = async () => {
    if (await ask('Xóa script?', 'Toàn bộ script và phụ đề CC của video bị xóa khi bấm "Lưu".'))
      patch({ script: null });
  };
  const setLines = (next: VideoLine[]) => script && patch({ script: { ...script, lines: next } });

  return (
    <Card title="Video, ảnh bìa, script, quiz" testId="video-editor" className="aud-editor">
      <p className="acc-muted">
        Ảnh bìa, script, quiz đều tùy chọn. Khi dạy, giáo viên bật script, phụ đề, quiz ở menu của
        khung.
      </p>
      <p className="acc-row">
        <span>
          Tệp video: <b data-testid="video-file-name">{draft.file?.name ?? view.video.name}</b>
        </span>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="video-replace"
          onClick={() => videoInput.current?.click()}
        >
          {busy === 'file' ? 'Đang tải…' : 'Đổi tệp…'}
        </button>
        <input
          ref={videoInput}
          type="file"
          hidden
          accept={ACCEPT.video}
          data-testid="video-replace-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) replaceVideo(f);
          }}
        />
      </p>

      <h3 className="acc-h3">Ảnh bìa</h3>
      <div className="acc-row">
        <label>
          <input
            type="radio"
            name="video-cover"
            checked={!draft.cover}
            disabled={!idle}
            data-testid="video-cover-first"
            onChange={() => void firstFrame()}
          />{' '}
          Khung hình đầu
        </label>
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={!idle}
          data-testid="video-cover-pick"
          onClick={() => coverInput.current?.click()}
        >
          {busy === 'cover' ? 'Đang tải…' : draft.cover ? 'Đổi ảnh bìa…' : 'Tải ảnh lên…'}
        </button>
        <input
          ref={coverInput}
          type="file"
          hidden
          accept={ACCEPT.image}
          data-testid="video-cover-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) pickCover(f);
          }}
        />
      </div>
      {draft.cover && draft.coverUrl && (
        <img
          className="aud-image"
          src={draft.coverUrl}
          alt="Ảnh bìa"
          data-testid="video-cover-image"
        />
      )}

      <h3 className="acc-h3">Script</h3>
      {view.services && !ready && (
        <p className="acc-muted" data-testid="video-no-stt">
          Admin chưa nhập khóa dịch vụ nên chưa tạo script, gợi ý câu hỏi được.
        </p>
      )}
      <ScriptMaker
        tid="video"
        disabled={!idle || !ready || !videoUrl}
        paste={paste}
        setPaste={setPaste}
        onMake={(mode) => void makeScript(mode)}
        running={busy === 'script' && <Running tid="video" text={step} onCancel={cancel} />}
      />
      {script && (
        <>
          <Tabs
            label="Kiểu xem script"
            items={[
              { id: 'script', label: 'Script (câu)' },
              { id: 'cc', label: 'Phụ đề CC' },
            ]}
            value={tab}
            onChange={(v) => setTab(v as 'script' | 'cc')}
          />
          <p className="acc-muted">
            {tab === 'script'
              ? 'Enter ngắt câu tại con trỏ, Backspace ở đầu câu gộp với câu trên. Chữ trong [ ] được che khi dạy.'
              : 'Mỗi ô là một cụm phụ đề. Enter ngắt cụm, Backspace ở đầu ô nối với cụm trước trong cùng câu.'}
          </p>
          {tab === 'script' ? (
            <ScriptLinesEdit
              tid="video"
              lines={lines}
              onChange={setLines}
              split={(l, a, b) => splitVideoLine(l, a, b, script.words)}
              merge={mergeVideoLines}
              // Sửa chữ một câu thì chia lại phụ đề của câu đó.
              edit={(l, html) => withBreaks({ ...l, html }, undefined)}
            />
          ) : (
            <VideoCaptions lines={lines} onChange={setLines} />
          )}
          <p className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--danger-line"
              disabled={!idle}
              data-testid="video-script-delete"
              onClick={() => void removeScript()}
            >
              Xóa script…
            </button>
          </p>
        </>
      )}

      <VideoQuizEditor
        // Đổi tệp thì mốc đang chọn, video xem trước làm lại từ đầu.
        key={draft.file?.hash ?? 'saved'}
        lib={lib}
        id={id}
        videoUrl={videoUrl}
        draft={draft}
        setDraft={setDraft}
        ready={ready}
        busy={busy}
        call={call}
        cancel={cancel}
      />
    </Card>
  );
}

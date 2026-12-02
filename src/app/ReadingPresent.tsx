// Màn "2. Trình bày" của Reading (SPEC §11.7, §11.8): giữa là khung dạy (bài đọc bên trái sửa tại chỗ, quiz bên
// phải), phải là panel ba thẻ Âm thanh · Từ mới · Quiz. Chọn từ, câu hỏi ở một bên thì sáng ở bên kia; sửa ở đâu cũng
// cập nhật cả hai. Mọi thay đổi nằm trong bản đang sửa (tự lưu ở màn sửa chung).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { keyOf, marksIn, blockText, type Pos } from '../core/readingKit';
import type { QuestionType } from '../core/audioKit';
import type { Theme } from '../core/types';
import { AUDIO_DENSITY } from '../lecture/frame/audioFrame';
import { QuizEdit } from '../lecture/frame/edit/QuizEdit';
import { READING_INITIAL, readingCourse, type ReadingState } from '../lecture/frame/readingFrame';
import { assetSrc } from '../lecture/ObjectView';
import { DEFAULT_THEME, colorOf, fontFamily, unit } from '../lecture/theme';
import { DEFAULT_TYPE, densityK, roleSize, typeOf } from '../core/typeScale';
import { Sound } from '../player/media';
import { soundTrack } from '../player/soundTrack';
import * as ops from './audioOps';
import { EditShell } from './EditShell';
import { ReadingAudioStep } from './ReadingAudioStep';
import { ReadingQuizStep } from './ReadingQuizStep';
import { ReadingStage } from './ReadingStage';
import { ReadingBody, ReadingVocab, useReadingText } from './ReadingTextStep';
import type { DraftReadingQuestion, ReadingStep } from './readingDraft';
import { systemTheme } from './systemTheme';
import './readingStage.css';

/** Phần quiz đang soạn (dạng chung của các thao tác quiz). */
interface QDoc {
  qtype: QuestionType;
  quiz: DraftReadingQuestion[];
}
type Tab = 'sound' | 'vocab' | 'quiz';
const TABS: { id: Tab; label: string }[] = [
  { id: 'sound', label: 'Âm thanh' },
  { id: 'vocab', label: 'Từ mới' },
  { id: 'quiz', label: 'Quiz' },
];

export function ReadingPresent(props: { p: ReadingStep; title: string; listening: boolean }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    let off = false;
    void systemTheme().then((t) => !off && setTheme(t ?? DEFAULT_THEME));
    return () => {
      off = true;
    };
  }, []);
  if (!theme) return <p className="acc-muted rview__wait">Đang mở bài đọc…</p>;
  return <Body {...props} theme={theme} />;
}

function Body({
  p,
  title,
  listening,
  theme,
}: {
  p: ReadingStep;
  title: string;
  listening: boolean;
  theme: Theme;
}) {
  const { draft, setDraft, locked, fileUrl } = p;
  const t = useReadingText(p);
  // Mở lên ở thẻ đầu có nội dung: Âm thanh nếu bài đã có âm, không thì Từ mới.
  const [tab, setTab] = useState<Tab>(draft.audio ? 'sound' : 'vocab');
  const [frame, setFrame] = useState<ReadingState>({ ...READING_INITIAL, split: true });
  /** Từ đang chọn (khóa của từ) và câu hỏi, đáp án đang chọn. */
  const [word, setWord] = useState<string | null>(null);
  const [qi, setQi] = useState<number | null>(null);
  const [opt, setOpt] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);

  const course = useMemo(
    () => readingCourse({ id: p.id, title, data: draft, fileUrl }, theme),
    // `fileUrl` đổi mỗi lần dựng; đường tệp chỉ phụ thuộc mã băm trong bài.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [p.id, title, draft, theme],
  );
  const [sound] = useState(() => new Sound());
  useEffect(() => () => sound.stop(), [sound]);
  useEffect(() => {
    if (!listening) sound.stop();
  }, [listening, sound]);
  const audioUrl = draft.audio ? fileUrl(draft.audio.file) : null;
  const trackOf = useCallback(
    (ref: string, source: string | null) =>
      soundTrack(
        sound,
        (r) => (r === 'asset:au_sound' ? audioUrl : assetSrc(course, r)),
        ref,
        source,
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sound, audioUrl],
  );

  const type = typeOf(theme) ?? DEFAULT_TYPE;
  const u = unit(course.frame);
  const density = densityK(type, AUDIO_DENSITY);
  const zoom = frame.zoom / 100;
  const size = (role: 'h2' | 'h3' | 'body' | 'aux') => roleSize(type, role, density) * u * zoom;

  // ----- Quiz -----
  const qtype: QuestionType = draft.qtype ?? 'one';
  const onQuiz = (f: (doc: QDoc) => QDoc) =>
    setDraft((d) => {
      const doc: QDoc = { qtype: d.qtype ?? 'one', quiz: d.quiz };
      const next = f(doc);
      return next === doc ? d : { ...d, quiz: next.quiz };
    });
  const withQuestion = (i: number, f: (doc: QDoc, id: string) => QDoc) => {
    const id = draft.quiz[i]?.id;
    if (id) onQuiz((doc) => f(doc, id));
  };
  const pickQuestion = (i: number, k: number | null) => {
    setTab('quiz');
    setQi(i);
    setOpt(k);
    setFrame((f) => ({ ...f, quiz: true, page: f.split ? f.page : 1 }));
    setMoves((m) => m + 1);
  };

  // ----- Từ mới: con trỏ trong [[từ]] của bài -> sáng dòng của từ ở panel -----
  const onCaret = useCallback(
    (at: Pos | null) => {
      if (!at) return;
      const b = draft.blocks[at.block];
      if (!b) return;
      const hit = marksIn(blockText(b)).find(
        (m) => m.kind === 'vocab' && at.at >= m.from && at.at <= m.to,
      );
      if (!hit) return;
      const mark = keyOf(hit.inner) || hit.inner.trim().toLowerCase();
      setWord(mark);
      setTab('vocab');
    },
    [draft.blocks],
  );
  /** Chọn một từ ở panel: dòng chứa từ trong bài sáng lên và được cuộn tới. */
  const pickWord = (mark: string) => {
    setWord(mark);
    const surface = t.surface.get(mark);
    const box = document.querySelector<HTMLElement>('.rd-stagebody .rd-text');
    if (!surface || !box) return;
    const needle = `[[${surface}`.toLowerCase();
    const hit = [...box.children].find(
      (el) =>
        el instanceof HTMLElement &&
        !el.dataset.pic &&
        el.textContent?.toLowerCase().includes(needle),
    );
    if (!(hit instanceof HTMLElement)) return;
    hit.scrollIntoView({ block: 'nearest' });
    hit.setAttribute('data-link', '1');
    setTimeout(() => hit.removeAttribute('data-link'), 1600);
  };

  // Có quiz thì khung hiện trang quiz (như Audio): theo dữ liệu đang có.
  const hasQuiz = draft.quiz.length > 0;
  const seen = useRef(hasQuiz);
  useEffect(() => {
    if (seen.current === hasQuiz) return;
    seen.current = hasQuiz;
    setFrame((f) => ({ ...f, quiz: true, split: hasQuiz ? true : f.split, page: 0 }));
  }, [hasQuiz]);

  const shared: ReadingStep = p;
  const panel =
    tab === 'sound' ? (
      <ReadingAudioStep {...shared} />
    ) : tab === 'vocab' ? (
      <ReadingVocab p={shared} t={t} on={word} onPick={pickWord} />
    ) : (
      <ReadingQuizStep
        {...shared}
        at={qi}
        onAt={(i) => {
          setQi(i);
          setOpt(null);
          setMoves((m) => m + 1);
          setFrame((f) => ({ ...f, quiz: true, page: f.split ? f.page : 1 }));
        }}
      />
    );

  return (
    <EditShell
      testId="reading-present"
      tabs={TABS}
      tab={tab}
      onTab={setTab}
      locked={locked}
      wide
      panel={panel}
    >
      <ReadingStage
        course={course}
        state={frame}
        onState={setFrame}
        track={trackOf}
        onTitle={() =>
          document.querySelector<HTMLInputElement>('[data-testid="edit-title"]')?.focus()
        }
      >
        {(slots) => (
          <>
            {slots.script && (
              <div
                className="lt-editscript rd-stagebody"
                data-testid="reading-stage-text"
                style={{
                  left: slots.script.x,
                  top: slots.script.y,
                  width: slots.script.w,
                  height: slots.script.h,
                  color: colorOf(theme, 'ink'),
                  fontFamily: fontFamily(theme.tokens.font.body),
                  ['--rs-body' as string]: `${size('body')}px`,
                  ['--rs-h1' as string]: `${size('h2')}px`,
                  ['--rs-h2' as string]: `${size('h3')}px`,
                  ['--rs-aux' as string]: `${size('aux')}px`,
                  ['--rs-pad' as string]: `${theme.tokens.space.md * u}px`,
                  ['--rs-gap' as string]: `${theme.tokens.space.sm * u}px`,
                }}
              >
                <ReadingBody p={shared} t={t} onCaret={onCaret} />
              </div>
            )}
            {slots.quiz && hasQuiz && (
              <QuizEdit
                course={course}
                rect={slots.quiz}
                quiz={draft.quiz}
                qtype={qtype}
                zoom={zoom}
                oneByOne={frame.oneByOne}
                at={qi ?? 0}
                selected={qi}
                option={opt}
                reveal={moves}
                onPick={pickQuestion}
                onStep={(i) => pickQuestion(i, null)}
                typing={{
                  scale: slots.scale,
                  locked,
                  onStem: (i, v) => withQuestion(i, (d, id) => ops.setStem(d, id, v)),
                  onOption: (i, k, v) => withQuestion(i, (d, id) => ops.setOption(d, id, k, v)),
                  onMark: (i, k) => withQuestion(i, (d, id) => ops.markAnswer(d, id, k)),
                  onDropOption: (i, k) => withQuestion(i, (d, id) => ops.dropOption(d, id, k)),
                  onAddOption: (i) => withQuestion(i, (d, id) => ops.addOption(d, id)),
                  onAgain: () => undefined,
                }}
              />
            )}
          </>
        )}
      </ReadingStage>
    </EditShell>
  );
}

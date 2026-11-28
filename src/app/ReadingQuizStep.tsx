// Bước 4 của Reading (SPEC §11.7): quiz như Audio, thêm vai của từng câu (tổng quan, chi tiết, tư duy phản biện) và
// câu dẫn chứng chọn ngay trên bài.
import { useState } from 'react';
import { asType, MAX_QUESTIONS, type QuestionType, type SuggestLevel } from '../core/audioKit';
import { roleOf, ROLE_NAME } from '../core/readingAi';
import { sentencesOf } from '../core/readingKit';
import { toast } from '../ui/overlay';
import { Badge } from './OpsKit';
import {
  ask,
  blankQuestion,
  confirmType,
  QuestionFields,
  QuizSettings,
  Running,
} from './partsEdit';
import type { DraftReadingQuestion, ReadingStep } from './readingDraft';

const short = (t: string) => (t.length > 40 ? `${t.slice(0, 40)}…` : t);

export function ReadingQuizStep({ lib, id, draft, setDraft, service, ready }: ReadingStep) {
  const { busy, call, cancel } = service;
  const idle = busy === null;
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<SuggestLevel>('medium');
  /** Câu hỏi đang chọn dẫn chứng. */
  const [picking, setPicking] = useState<string | null>(null);
  const quiz = draft.quiz;
  const type = draft.qtype ?? 'one';
  const list = sentencesOf(draft.blocks);
  const at = new Map<string, number>();
  list.forEach((s, i) => at.has(s.key) || at.set(s.key, i));

  const change = (qid: string, p: Partial<DraftReadingQuestion>) =>
    setDraft((d) => ({ ...d, quiz: d.quiz.map((q) => (q.id === qid ? { ...q, ...p } : q)) }));
  const drop = async (q: DraftReadingQuestion, i: number) => {
    if (!(await ask(`Xóa câu ${i + 1}?`, q.q || 'Câu chưa có nội dung.'))) return;
    setDraft((d) => ({ ...d, quiz: d.quiz.filter((x) => x.id !== q.id) }));
    setPicking(null);
  };
  /** Không có `replace`: tạo lại cả quiz, câu cũ chỉ bị thay khi câu mới đã về. */
  const make = async (replace?: DraftReadingQuestion) => {
    if (!list.length) return toast('Chưa có bài đọc.', 'warn');
    if (
      !replace &&
      quiz.length &&
      !(await ask(
        'Tạo lại toàn bộ quiz?',
        `Đang có ${quiz.length} câu hỏi (gồm cả câu soạn tay). Tất cả được thay khi câu mới về.`,
        'Tạo lại',
      ))
    )
      return;
    const index = replace ? quiz.findIndex((q) => q.id === replace.id) : -1;
    call(
      'quiz',
      (signal) =>
        lib.readingQuiz(
          id,
          {
            sentences: list.map((s) => s.text),
            count: replace ? 1 : count,
            level,
            type,
            avoid: quiz.map((q) => q.q).filter(Boolean),
            role: replace ? roleOf(index, quiz.length) : undefined,
            cefr: draft.bodyLevel,
            genre: draft.genre,
          },
          signal,
        ),
      (r) => {
        const made: DraftReadingQuestion[] = r.questions.map((q) => ({ ...q, draft: true }));
        if (!made.length) return;
        setDraft((d) => ({
          ...d,
          qtype: d.qtype ?? type,
          quiz: replace
            ? d.quiz.map((x) => (x.id === replace.id ? { ...made[0], id: replace.id } : x))
            : made.slice(0, MAX_QUESTIONS),
        }));
        setPicking(null);
        toast('Câu mới là bản nháp: xem lại rồi bấm "Lưu".');
      },
    );
  };
  const setType = async (next: QuestionType) => {
    if (!(await confirmType(quiz, next))) return;
    setDraft((d) => ({
      ...d,
      qtype: next,
      quiz: d.quiz.map((q) => ({ ...q, answer: asType(q.answer, next) })),
    }));
  };

  const chosen = quiz.find((q) => q.id === picking) ?? null;
  const flip = (key: string) => {
    if (!chosen) return;
    const have = chosen.evidence ?? [];
    change(chosen.id, {
      evidence: have.includes(key) ? have.filter((k) => k !== key) : [...have, key],
    });
  };

  return (
    <div className={chosen ? 'rd-two' : 'rd-one'}>
      <section className="rd-pane">
        <div className="acc-row aud-suggest">
          <QuizSettings
            tid="reading"
            count={count}
            setCount={setCount}
            level={level}
            setLevel={setLevel}
            type={type}
            onType={(t) => void setType(t)}
          />
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!idle || !ready || !list.length}
            data-testid="reading-quiz-gen"
            onClick={() => void make()}
          >
            Gen Quiz
          </button>
          {busy === 'quiz' && <Running tid="reading" text="Đang tạo câu hỏi…" onCancel={cancel} />}
        </div>
        <p className="acc-muted">
          Câu 1 hỏi tổng quan, các câu giữa hỏi ý theo thứ tự trong bài, câu cuối là câu khó về tư
          duy phản biện.
        </p>
        <ol className="aud-quiz">
          {quiz.map((q, i) => {
            const evidence = q.evidence ?? [];
            const lost = evidence.filter((k) => !at.has(k));
            return (
              <li key={q.id} data-testid="reading-question" data-on={picking === q.id}>
                <QuestionFields
                  tid="reading"
                  q={q}
                  no={i + 1}
                  type={type}
                  draft={q.draft}
                  lines={[]}
                  onChange={(p) => change(q.id, p)}
                  onDrop={() => void drop(q, i)}
                  onRegen={ready && q.draft ? () => void make(q) : undefined}
                  regenOff={!idle}
                  extra={<Badge>{ROLE_NAME[roleOf(i, quiz.length)]}</Badge>}
                />
                <p className="acc-row rd-evidence" data-testid="reading-evidence">
                  <span className="acc-muted">Câu dẫn chứng:</span>
                  {evidence
                    .filter((k) => at.has(k))
                    .map((k) => (
                      <span key={k} className="rd-chip">
                        Câu {at.get(k)! + 1} · {short(list[at.get(k)!].text)}
                      </span>
                    ))}
                  {!evidence.length && <span className="acc-muted">không có</span>}
                  {lost.length > 0 && (
                    <>
                      <span className="aud-error">Cần chọn lại ({lost.length} câu đã đổi)</span>
                      <button
                        type="button"
                        className="ui-btn ui-btn--line"
                        onClick={() =>
                          change(q.id, { evidence: evidence.filter((k) => at.has(k)) })
                        }
                      >
                        Bỏ câu đã đổi
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="ui-btn ui-btn--line"
                    aria-pressed={picking === q.id}
                    data-testid="reading-pick-evidence"
                    onClick={() => setPicking(picking === q.id ? null : q.id)}
                  >
                    {picking === q.id ? 'Xong chọn câu' : 'Chọn câu'}
                  </button>
                </p>
              </li>
            );
          })}
        </ol>
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={quiz.length >= MAX_QUESTIONS}
            data-testid="reading-add-question"
            onClick={() =>
              setDraft((d) => ({
                ...d,
                qtype: type,
                quiz: [...d.quiz, blankQuestion(type)],
              }))
            }
          >
            + Thêm câu
          </button>
        </p>
      </section>
      {chosen && (
        <section className="rd-pane rd-pane--sticky" aria-label="Chọn câu dẫn chứng">
          <b>Đang chọn dẫn chứng cho câu {quiz.indexOf(chosen) + 1}</b>
          <p className="acc-muted">
            Bấm câu để chọn hoặc bỏ. Một câu hỏi có thể có nhiều câu, hoặc không có.
          </p>
          <div className="rd-listen" data-testid="reading-evidence-text">
            {draft.blocks.map((b, n) => (
              <p key={n} data-h={b.h}>
                {list.map((s, i) =>
                  s.block !== n ? null : (
                    <button
                      key={i}
                      type="button"
                      className="rd-sentence"
                      aria-pressed={!!chosen.evidence?.includes(s.key)}
                      onClick={() => flip(s.key)}
                    >
                      {s.text}
                    </button>
                  ),
                )}
              </p>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// Quiz của một icon (Ảnh tương tác) hay một điểm (Map tour), SPEC §11.7: câu nhập tay hoặc "AI Gen" từ chữ; câu
// mới là Nháp; tạo lại cả nhóm thì hỏi và chỉ thay khi câu mới đã về. Tối đa 50 câu cả bài.
import {
  LEVEL_NAME,
  MAX_QUESTIONS,
  SUGGEST_COUNTS,
  type AudioQuestion,
  type QuestionType,
  type SuggestLevel,
} from '../core/audioKit';
import { newId } from '../core/ids';
import { toast } from '../ui/overlay';
import { ask, blankQuestion, QuestionFields, Running, type useService } from './partsEdit';

export type DraftQuestion = AudioQuestion & { draft?: boolean };

export interface GenChoice {
  count: number;
  level: SuggestLevel;
}

export function OwnerQuiz<Q extends DraftQuestion, K extends string>({
  tid,
  quiz,
  mine: isMine,
  own,
  update,
  type,
  suggest: call,
  source,
  words,
  ready,
  locked,
  service,
  gen,
  setGen,
}: {
  tid: string;
  /** Mọi câu của bài. */
  quiz: Q[];
  /** Câu thuộc nhóm đang sửa. */
  mine: (q: Q) => boolean;
  /** Gắn một câu vào nhóm đang sửa. */
  own: (q: DraftQuestion) => Q;
  /** Đổi danh sách câu (đọc bản mới nhất); nhóm đã bị xóa thì bỏ qua. */
  update: (f: (quiz: Q[]) => Q[]) => void;
  type: QuestionType;
  /** Gọi dịch vụ gợi ý câu. */
  suggest: (
    v: { count: number; level: SuggestLevel; type: QuestionType; avoid: string[] },
    signal: AbortSignal,
  ) => Promise<{ questions: AudioQuestion[] }>;
  /** Có chữ để gợi ý chưa. */
  source: boolean;
  words: {
    /** "icon" hay "điểm". */
    noun: string;
    /** "mỗi ảnh" hay "cả bài". */
    scope: string;
    /** Lời nhắc khi chưa có chữ và khi đã có chữ. */
    empty: string;
    from: string;
  };
  ready: boolean;
  locked: boolean;
  service: ReturnType<typeof useService<K | 'quiz'>>;
  gen: GenChoice;
  setGen: (g: GenChoice) => void;
}) {
  const mine = quiz.filter(isMine);
  const idle = service.busy === null && !locked;
  const full = quiz.length >= MAX_QUESTIONS;
  const change = (id: string, p: Partial<AudioQuestion>) =>
    update((all) => all.map((q) => (q.id === id ? { ...q, ...p } : q)));
  const drop = async (q: Q, no: number) => {
    if (!(await ask(`Xóa câu Q${no}?`, q.q || 'Câu chưa có nội dung.'))) return;
    update((all) => all.filter((x) => x.id !== q.id));
  };
  const overLimit = () =>
    toast(`Tối đa ${MAX_QUESTIONS} câu ${words.scope}. Bớt câu hoặc chọn ít câu hơn.`, 'error');
  /** Không có `one`: thay mọi câu của nhóm, câu cũ chỉ bị thay khi câu mới đã về. */
  const suggest = async (one?: Q) => {
    if (!one) {
      if (quiz.length - mine.length + gen.count > MAX_QUESTIONS) return overLimit();
      if (
        mine.length &&
        !(await ask(
          `Thay ${mine.length} câu của ${words.noun} này?`,
          `Tạo ${gen.count} câu mới, mức ${LEVEL_NAME[gen.level]}. Câu cũ được thay khi câu mới về.`,
          'Thay',
        ))
      )
        return;
    }
    service.call(
      'quiz',
      (signal) =>
        call(
          {
            count: one ? 1 : gen.count,
            level: gen.level,
            type,
            avoid: quiz.map((q) => q.q).filter(Boolean),
          },
          signal,
        ),
      (r) => {
        const made = r.questions.map((q) =>
          own({ id: q.id, q: q.q, options: q.options, answer: q.answer, draft: true }),
        );
        if (!made.length) return;
        update((all) => {
          // Câu đã bị xóa trong lúc chờ thì bỏ kết quả.
          if (one) return all.map((x) => (x.id === one.id ? { ...made[0], id: one.id } : x));
          const rest = all.filter((q) => !isMine(q));
          if (rest.length + made.length > MAX_QUESTIONS) {
            overLimit();
            return all;
          }
          return [...rest, ...made];
        });
        toast('Câu gợi ý là bản nháp: xem lại rồi bấm "Lưu".');
      },
    );
  };
  return (
    <>
      <ol className="aud-quiz">
        {mine.map((q, i) => (
          <li key={q.id} data-testid={`${tid}-question`}>
            <QuestionFields
              tid={tid}
              q={q}
              no={i + 1}
              head={`Q${i + 1}`}
              type={type}
              draft={q.draft}
              lines={[]}
              onChange={(p) => change(q.id, p)}
              onDrop={() => void drop(q, i + 1)}
              onRegen={() => void suggest(q)}
              regenOff={!idle || !ready || !source}
            />
          </li>
        ))}
      </ol>
      <p className="acc-row">
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={full || locked}
          title={full ? `Tối đa ${MAX_QUESTIONS} câu ${words.scope}` : undefined}
          data-testid={`${tid}-add-question`}
          onClick={() =>
            update((all) =>
              all.length >= MAX_QUESTIONS
                ? all
                : [...all, own({ ...blankQuestion(type), id: newId('q') })],
            )
          }
        >
          + Câu hỏi
        </button>
      </p>
      <div className="acc-row">
        <select
          className="ui-input img-voice"
          aria-label="Số câu"
          value={gen.count}
          data-testid={`${tid}-count`}
          onChange={(e) => setGen({ ...gen, count: Number(e.target.value) })}
        >
          {SUGGEST_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n} câu
            </option>
          ))}
        </select>
        <select
          className="ui-input img-voice"
          aria-label="Độ khó"
          value={gen.level}
          data-testid={`${tid}-level`}
          onChange={(e) => setGen({ ...gen, level: e.target.value as SuggestLevel })}
        >
          {(Object.keys(LEVEL_NAME) as SuggestLevel[]).map((k) => (
            <option key={k} value={k}>
              {LEVEL_NAME[k]}
            </option>
          ))}
        </select>
        {service.busy === 'quiz' ? (
          <Running tid={`${tid}-quiz`} text="Đang tạo câu hỏi…" onCancel={service.cancel} />
        ) : (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={!idle || !ready || !source}
            title={source ? undefined : words.empty}
            data-testid={`${tid}-ai`}
            onClick={() => void suggest()}
          >
            AI Gen
          </button>
        )}
      </div>
      <p className="acc-muted">
        {!ready
          ? 'Admin chưa nhập khóa dịch vụ nên chưa gợi ý câu hỏi được.'
          : source
            ? `${words.from} Câu mới là Nháp, bấm Lưu là dùng khi dạy.`
            : `${words.empty}.`}
      </p>
    </>
  );
}

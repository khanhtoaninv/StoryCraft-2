// Kết quả chấm bài đọc (SPEC §11.7, bản 3.12; màn 2, 4 bản phác): ô đánh giá, bảng điểm từng tiêu chí (mỗi lúc mở
// một hàng), cảnh báo soát, "Xem tiêu chí", "Viết lại" và hộp chọn cấp, thể loại khi "Chấm bài".
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { COMPOSE_LEVELS } from '../core/readingCompose';
import {
  LABEL_NAME,
  NOTE_MAX,
  scoreText,
  targetList,
  totalText,
  weakRows,
  type GradeRow,
  type GradeView,
} from '../core/readingGrade';
import { BANDS, GOAL } from '../core/readingRubric';
import type { LibApi, ReadingChoices } from '../core/serverLib';
import { Icon } from '../ui/Icon';
import './reading-grade.css';

const MARK = { pass: '✓ ', review: '! ', fail: '✕ ' } as const;

/** Ô đánh giá, ví dụ "8,2 · Đạt"; chưa chấm thì "Chưa chấm". Có `onOpen` thì bấm được. */
export function GradeChip({
  grade,
  onOpen,
  open,
}: {
  grade: GradeView | null | undefined;
  onOpen?: () => void;
  open?: boolean;
}) {
  const old = grade ? (grade.oldText ? 'Điểm cũ' : grade.oldCriteria ? 'Tiêu chí cũ' : '') : '';
  const face = grade
    ? `${MARK[grade.label]}${totalText(grade.score)} · ${LABEL_NAME[grade.label]}`
    : 'Chưa chấm';
  const props = {
    className: 'ev-chip',
    'data-label': grade?.label ?? 'none',
    'data-testid': 'reading-grade-chip',
  };
  return (
    <>
      {onOpen ? (
        <button type="button" {...props} aria-expanded={open} onClick={onOpen}>
          {face}
        </button>
      ) : (
        <span {...props}>{face}</span>
      )}
      {old && <span className="ev-old">{old}</span>}
    </>
  );
}

/** Đọc thể loại, độ dài và tiêu chí chấm đang dùng. */
export function useChoices(lib: LibApi, fallback: ReadingChoices) {
  const [choices, setChoices] = useState(fallback);
  useEffect(() => {
    let stale = false;
    lib
      .readingCriteria()
      .then((c) => !stale && setChoices(c))
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [lib]);
  return choices;
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog
      ref={box}
      className="ev-modal"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Phím tắt của màn phía sau (Hoàn tác, Esc) không nhận phím gõ trong hộp.
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header className="ev-modal__head">
        <b className="rd-title">{title}</b>
        <button type="button" className="ui-btn" aria-label="Đóng" onClick={onClose}>
          <Icon name="close" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

/** "Xem tiêu chí" (chỉ đọc). */
export function CriteriaView({ lib, onClose }: { lib: LibApi; onClose: () => void }) {
  const [data, setData] = useState<ReadingChoices | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    lib.readingCriteria().then(setData, (e: Error) => setError(e.message));
  }, [lib]);
  return (
    <Modal title="Tiêu chí chấm" onClose={onClose}>
      <div className="ev-criteria" data-testid="reading-criteria-view">
        {error && <p className="aud-error">{error}</p>}
        {!data && !error && <p className="acc-muted">Đang tải…</p>}
        {data?.score.items
          .filter((x) => !x.hidden)
          .map((x) => (
            <section key={x.id}>
              <b>{x.name}</b>
              <p className="acc-muted">{x.desc}</p>
              {x.bands && (
                <ul>
                  {x.bands.map((t, i) => (
                    <li key={BANDS[i]}>
                      {BANDS[i]}: {t}
                    </li>
                  ))}
                </ul>
              )}
              {x.id === GOAL && (
                <ul>
                  {data.score.parts
                    .filter((p) => !p.hidden)
                    .map((p) => (
                      <li key={p.id}>
                        {p.name}: {p.desc}
                      </li>
                    ))}
                </ul>
              )}
            </section>
          ))}
        {data && (
          <p>
            <b>Đạt:</b> chung ≥ {data.score.labels.pass.avg}, chính xác ≥{' '}
            {data.score.labels.pass.accuracy}, không tiêu chí nào &lt;{' '}
            {data.score.labels.pass.floor}. <b>Chưa đạt:</b> chính xác &lt;{' '}
            {data.score.labels.fail.accuracy} hoặc có tiêu chí &lt; {data.score.labels.fail.floor}.
          </p>
        )}
      </div>
    </Modal>
  );
}

export interface GradeChoice {
  level: string;
  genre: string;
  targets: string[];
}

/** "Chấm bài": chọn cấp, thể loại, thêm "Từ / cấu trúc cần học" nếu muốn. */
export function GradeDialog({
  choices,
  initial,
  onClose,
  onRun,
}: {
  choices: ReadingChoices;
  initial: Partial<GradeChoice>;
  onClose: () => void;
  onRun: (v: GradeChoice) => void;
}) {
  const [level, setLevel] = useState(
    (COMPOSE_LEVELS as readonly string[]).includes(initial.level ?? '') ? initial.level! : 'A2',
  );
  const [genre, setGenre] = useState(initial.genre ?? '');
  const [targets, setTargets] = useState((initial.targets ?? []).join('\n'));
  const genreId = choices.genres.some((g) => g.id === genre)
    ? genre
    : (choices.genres[0]?.id ?? '');
  return (
    <Modal title="Chấm bài" onClose={onClose}>
      <label className="rd-field">
        <span className="rd-field__label">Cấp</span>
        <select
          className="ui-input"
          value={level}
          data-testid="reading-grade-level"
          onChange={(e) => setLevel(e.target.value)}
        >
          {COMPOSE_LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      <label className="rd-field">
        <span className="rd-field__label">Thể loại</span>
        <select
          className="ui-input"
          value={genreId}
          data-testid="reading-grade-genre"
          onChange={(e) => setGenre(e.target.value)}
        >
          {choices.genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <label className="rd-field">
        <span className="rd-field__label">
          Từ / cấu trúc cần học (không bắt buộc, mỗi dòng một mục)
        </span>
        <textarea
          className="ui-input ev-area"
          rows={3}
          value={targets}
          data-testid="reading-grade-targets"
          onChange={(e) => setTargets(e.target.value)}
        />
      </label>
      <p className="acc-row ev-modal__foot">
        <button type="button" className="ui-btn" onClick={onClose}>
          Hủy
        </button>
        <button
          type="button"
          className="ui-btn ui-btn--primary"
          disabled={!genreId}
          data-testid="reading-grade-run"
          onClick={() => onRun({ level, genre: genreId, targets: targetList(targets) })}
        >
          Chấm bài
        </button>
      </p>
    </Modal>
  );
}

const when = (at: number) => {
  const d = new Date(at);
  const time = d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString()
    ? time
    : `${time} ${d.toLocaleDateString('vi-VN')}`;
};

export function EvalPanel({
  lib,
  grade,
  warnings,
  open: opened,
  setOpen: setOpened,
  run,
  rewrite,
}: {
  lib: LibApi;
  grade: GradeView | null;
  /** Cảnh báo soát của bản soạn (thiếu ý, số liệu mâu thuẫn…), một hàng trong bảng. */
  warnings?: { count: number; body: ReactNode };
  /** Hàng đang mở (màn soạn dùng để tô câu). */
  open?: string;
  setOpen?: (id: string) => void;
  /** "Chấm bài" / "Chấm lại"; không có thì chỉ xem. */
  run?: { label: string; disabled: boolean; go: () => void };
  rewrite?: { disabled: boolean; why?: string; go: (note: string) => void };
}) {
  const [own, setOwn] = useState('');
  const open = opened ?? own;
  const setOpen = setOpened ?? setOwn;
  const [note, setNote] = useState('');
  const [viewing, setViewing] = useState(false);
  const [trials, setTrials] = useState(false);

  const row = (id: string, face: ReactNode, body: ReactNode, low = false) => (
    <div className="ev-row" key={id}>
      <button
        type="button"
        className="ev-row__head"
        aria-expanded={open === id}
        data-low={low || undefined}
        data-testid={`reading-row-${id}`}
        onClick={() => setOpen(open === id ? '' : id)}
      >
        {face}
        <span aria-hidden="true" className="ev-row__mark">
          {open === id ? '▴' : '▾'}
        </span>
      </button>
      {open === id && <div className="ev-row__body">{body}</div>}
    </div>
  );
  const scored = (r: GradeRow) =>
    row(
      r.id,
      <>
        <span className="ev-row__name">
          {r.no}. {r.name}
          {r.score === null ? ' (không áp dụng)' : ''}
        </span>
        <span aria-hidden="true" className="ev-bar">
          <span style={{ width: `${(r.score ?? 0) * 10}%` }} />
        </span>
        <b className="ev-row__num">{r.score === null ? '–' : scoreText(r.score)}</b>
      </>,
      <>
        <span>{r.why}</span>
        {r.quote && <span className="ev-quote">“{r.quote}”</span>}
        {r.fix && (
          <span>
            <b>Cách sửa:</b> {r.fix}
          </span>
        )}
        {r.id === 'c4b' && !!grade?.questions.length && (
          <>
            <button
              type="button"
              className="ui-btn ui-btn--line ev-small"
              data-testid="reading-trial-open"
              onClick={() => setTrials((v) => !v)}
            >
              {trials ? 'Ẩn câu hỏi thử' : `Xem ${grade.questions.length} câu`}
            </button>
            {trials && (
              <ol className="ev-trials" data-testid="reading-trials">
                {grade.questions.map((q, i) => (
                  <li key={i}>
                    <b>{q.question}</b>
                    <ul>
                      {q.options.map((o, k) => (
                        <li key={k} data-right={k === q.answer || undefined}>
                          {'ABCD'[k]}. {o}
                          {k === q.answer ? ' ✓' : ''}
                        </li>
                      ))}
                    </ul>
                    <span className="acc-muted">
                      {q.genre ? 'Về thể loại · ' : ''}
                      {q.evidence
                        ? `Dẫn chứng: ${q.evidence}`
                        : 'Không có câu dẫn chứng: không tính'}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </>,
      r.score !== null && r.score < 8,
    );

  const old = grade && (grade.oldText || grade.oldCriteria);
  return (
    <div className="ev" data-testid="reading-eval">
      {grade ? (
        <div className="ev-top">
          <span className="ev-score" data-testid="reading-score">
            {totalText(grade.score)}
          </span>
          <div className="ev-top__side">
            <span className="ev-chip" data-label={grade.label} data-testid="reading-label">
              {MARK[grade.label]}
              {LABEL_NAME[grade.label]}
            </span>
            <span className="acc-muted ev-small">
              Chấm lúc {when(grade.at)}
              {grade.flags.length ? ` · ${grade.flags.length} cờ cần kiểm tra` : ''}
              {grade.noSources ? ' · Chưa đối chiếu tư liệu' : ''}
            </span>
          </div>
        </div>
      ) : (
        <div className="ev-top">
          <GradeChip grade={null} />
        </div>
      )}
      {(old || (!grade && run)) && (
        <p className="acc-row">
          {old && (
            <span className="ev-old" data-testid="reading-grade-old">
              {grade.oldText ? 'Điểm cũ' : 'Chấm theo tiêu chí cũ'}
            </span>
          )}
          {run && (
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={run.disabled}
              data-testid="reading-grade-btn"
              onClick={run.go}
            >
              {run.label}
            </button>
          )}
        </p>
      )}
      <div className="ev-rows">
        {/* Bản phác chỉ vẽ 4a, 4b, 4c: dòng gộp của tiêu chí 4 không hiện. */}
        {grade?.rows.filter((r) => r.id !== GOAL).map(scored)}
        {!!grade?.flags.length &&
          row(
            'flags',
            <span className="ev-row__name">Cần kiểm tra ({grade.flags.length})</span>,
            <ul>
              {grade.flags.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>,
          )}
        {warnings &&
          row(
            'warnings',
            <span className="ev-row__name">Cảnh báo soát ({warnings.count})</span>,
            warnings.body,
          )}
      </div>
      {grade && (
        <button
          type="button"
          className="ui-btn ev-link"
          data-testid="reading-criteria-open"
          onClick={() => setViewing(true)}
        >
          Xem tiêu chí
        </button>
      )}
      {grade && rewrite && !old && weakRows(grade).length > 0 && (
        <div className="ev-again">
          <label className="rd-field">
            <span className="rd-field__label">
              Chưa ưng? Dặn thêm cho lần viết lại (không bắt buộc)
            </span>
            <span className="ev-again__line">
              <input
                className="ui-input"
                maxLength={NOTE_MAX}
                placeholder="Ví dụ: thêm câu bị động"
                value={note}
                data-own-undo
                data-testid="reading-rewrite-note"
                onChange={(e) => setNote(e.target.value)}
              />
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={rewrite.disabled}
                title={rewrite.why}
                data-testid="reading-rewrite"
                onClick={() => rewrite.go(note.trim())}
              >
                Viết lại
              </button>
            </span>
          </label>
          {rewrite.why && <span className="acc-muted ev-small">{rewrite.why}</span>}
        </div>
      )}
      {viewing && <CriteriaView lib={lib} onClose={() => setViewing(false)} />}
    </div>
  );
}

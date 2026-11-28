// "Thử" của Cài đặt › Dạng bài (SPEC §11.7): soạn từ tư liệu mẫu, chấm một bài mẫu, tạo câu hỏi cho bài mẫu; hiện
// cạnh nhau kết quả của bản đang dùng và bản đang sửa. Không lưu vào bài nào.
import { useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import {
  checkByCode,
  COMPOSE_LEVELS,
  DEFAULT_CRITERIA,
  TRY_MAX,
  type ComposeLevel,
  type Criteria,
  type Review,
  type Section,
} from '../core/readingCompose';
import { LABEL_NAME, scoreText, targetList, totalText, type Grade } from '../core/readingGrade';
import type { ReadingQuestion } from '../core/readingKit';
import { useAccount } from './accountState';
import { Running, useService } from './partsEdit';
import { ReadingCheck } from './ReadingCheck';

interface Tried {
  text?: string;
  missing?: string[];
  review?: Review | null;
  grade?: Grade;
  questions?: ReadingQuestion[];
}
type What = 'compose' | 'grade' | 'quiz';

const LABELS: Record<What, { sample: string; run: string; busy: string }> = {
  compose: { sample: 'Tư liệu mẫu', run: 'Soạn thử', busy: 'Đang soạn hai bản…' },
  grade: { sample: 'Bài mẫu', run: 'Chấm thử', busy: 'Đang chấm hai bản…' },
  quiz: { sample: 'Bài mẫu', run: 'Tạo câu hỏi thử', busy: 'Đang tạo câu hỏi…' },
};

export function DangBaiTry({
  section,
  saved,
  draft,
}: {
  section: Section;
  saved: Criteria;
  draft: Criteria | null;
}) {
  const what: What = section === 'score' ? 'grade' : section === 'question' ? 'quiz' : 'compose';
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const { busy, call, cancel } = useService<'try'>(user);
  const [text, setText] = useState('');
  const [material, setMaterial] = useState('');
  const [targets, setTargets] = useState('');
  const [level, setLevel] = useState<ComposeLevel>('A2');
  const [genre, setGenre] = useState('info');
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState('medium');
  const [result, setResult] = useState<{
    now: Tried | null;
    next: Tried;
    rules: [Criteria, Criteria];
    level: ComposeLevel;
    text: string;
  } | null>(null);
  const genres = (draft ?? DEFAULT_CRITERIA).genres.filter((g) => !g.hidden);
  const genreId = genres.some((g) => g.id === genre) ? genre : (genres[0]?.id ?? 'info');
  const names = LABELS[what];

  const run = () => {
    if (!draft) return;
    const rules: [Criteria, Criteria] = [saved, draft];
    // Thể loại vừa thêm chưa có ở bản đang dùng: chỉ chạy bản đang sửa.
    const known = saved.genres.some((g) => g.id === genreId && !g.hidden);
    const one = async (criteria: Criteria | null, signal: AbortSignal) => {
      const r = await api<Tried>(
        'POST',
        '/sys/settings/reading/try',
        {
          what,
          text,
          material,
          targets: targetList(targets),
          level,
          genre: genreId,
          count,
          difficulty,
          criteria,
        },
        {},
        signal,
      );
      if (!r.ok) throw new Error(r.message);
      return r.data;
    };
    call(
      'try',
      async (signal) => {
        const [now, next] = await Promise.all([
          known ? one(null, signal) : null,
          one(rules[1], signal),
        ]);
        return { now, next, rules, level, text };
      },
      setResult,
    );
  };

  const body = (t: Tried, rules: Criteria): ReactNode => {
    if (t.grade) {
      const g = t.grade;
      return (
        <>
          <p className="acc-row">
            <span className="ev-score">{totalText(g.score)}</span>
            <span className="ev-chip" data-label={g.label}>
              {LABEL_NAME[g.label]}
            </span>
          </p>
          <ul className="db-tried">
            {g.rows.map((r) => (
              <li key={r.id}>
                <b>
                  {r.no}. {r.name}: {r.score === null ? '–' : scoreText(r.score)}
                </b>
                <span>{r.why}</span>
                {r.quote && <span className="ev-quote">“{r.quote}”</span>}
              </li>
            ))}
          </ul>
        </>
      );
    }
    if (t.questions)
      return (
        <ol className="db-tried">
          {t.questions.map((q) => (
            <li key={q.id}>
              <b>{q.q}</b>
              {q.options.map((o, k) => (
                <span key={k}>
                  {'ABCD'[k]}. {o}
                  {[q.answer].flat().includes(k) ? ' ✓' : ''}
                </span>
              ))}
            </li>
          ))}
        </ol>
      );
    const code = checkByCode(
      t.text ?? '',
      [{ name: 'Mẫu', text: result!.text }],
      rules.levels[COMPOSE_LEVELS.indexOf(result!.level)],
    );
    return (
      <>
        <p className="acc-muted">
          {code.words} từ · trung bình {code.per} từ mỗi câu
        </p>
        <textarea
          className="ui-input rd-original"
          aria-label="Bài soạn thử"
          readOnly
          value={t.text}
        />
        <ReadingCheck
          code={code}
          review={t.review ?? null}
          missing={t.missing ?? []}
          names={['Mẫu']}
        />
      </>
    );
  };

  return (
    <section className="db-try" aria-label="Thử" data-testid="sys-reading-try">
      <label className="rd-field">
        <span className="rd-field__label">
          {names.sample} ({text.length} / {TRY_MAX})
        </span>
        <textarea
          className="ui-input db-area"
          rows={5}
          maxLength={TRY_MAX}
          value={text}
          data-testid="sys-reading-sample"
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {what === 'grade' && (
        <div className="db-grid">
          <label className="rd-field">
            <span className="rd-field__label">Tư liệu của bài mẫu (không bắt buộc)</span>
            <textarea
              className="ui-input db-area"
              rows={3}
              maxLength={TRY_MAX}
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
            />
          </label>
          <label className="rd-field">
            <span className="rd-field__label">Từ / cấu trúc cần học (không bắt buộc)</span>
            <textarea
              className="ui-input db-area"
              rows={3}
              value={targets}
              onChange={(e) => setTargets(e.target.value)}
            />
          </label>
        </div>
      )}
      <p className="acc-row">
        <select
          className="ui-input rd-size"
          aria-label="Cấp để thử"
          value={level}
          onChange={(e) => setLevel(e.target.value as ComposeLevel)}
        >
          {COMPOSE_LEVELS.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select
          className="ui-input rd-size"
          aria-label="Thể loại để thử"
          value={genreId}
          onChange={(e) => setGenre(e.target.value)}
        >
          {genres.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name || '(chưa đặt tên)'}
            </option>
          ))}
        </select>
        {what === 'quiz' && (
          <>
            <select
              className="ui-input rd-size"
              aria-label="Số câu"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {[3, 5, 8].map((n) => (
                <option key={n} value={n}>
                  {n} câu
                </option>
              ))}
            </select>
            <select
              className="ui-input rd-size"
              aria-label="Độ khó"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
            >
              <option value="easy">Dễ</option>
              <option value="medium">Vừa</option>
              <option value="hard">Khó</option>
            </select>
          </>
        )}
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={busy !== null || !text.trim() || !draft}
          data-testid="sys-reading-run"
          onClick={run}
        >
          {names.run}
        </button>
        {busy === 'try' && <Running tid="sys-reading" text={names.busy} onCancel={cancel} />}
      </p>
      {result && (
        <div className="rd-two" data-testid="sys-reading-tried">
          {result.now ? (
            <section className="rd-pane" aria-label="Bản đang dùng">
              <b>Bản đang dùng</b>
              {body(result.now, result.rules[0])}
            </section>
          ) : (
            <p className="acc-muted">Bản đang dùng chưa có thể loại này.</p>
          )}
          <section className="rd-pane" aria-label="Bản đang sửa">
            <b>Bản đang sửa</b>
            {body(result.next, result.rules[1])}
          </section>
        </div>
      )}
    </section>
  );
}

// Cài đặt › Dạng bài (SPEC §11.7, §15; chỉ Admin): cây "Reading" bốn mục (Soạn bài, Thể loại, Chấm bài, Câu hỏi),
// đầu khối có bản đang dùng, "Tiêu chí mặc định" (chỉ mục đang mở), "Bản cũ", "Thử" và "Lưu". Một bản tiêu chí cho cả
// bốn mục, giữ 20 bản gần nhất.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { api } from '../core/apiClient';
import { newId } from '../core/ids';
import {
  checkCriteria,
  DEFAULT_CRITERIA,
  GENRES_MAX,
  LOCKED_RULES,
  RULES_MAX,
  SECTION_NAME,
  SECTIONS,
  withDefault,
  type ComposeLevel,
  type Criteria,
  type Genre,
  type LevelRule,
  type Section,
} from '../core/readingCompose';
import {
  BANDS,
  FIXED_ITEMS,
  GOAL,
  LOCKED_QUESTION,
  LOCKED_SCORE,
  MAIN_MAX,
  QUESTION_RULES_MAX,
  type QuestionRules,
  type ScoreItem,
  type ScoreRules,
} from '../core/readingRubric';
import { toast } from '../ui/overlay';
import { DangBaiTry } from './DangBaiTry';
import { useLeaveGuard } from './leaveGuard';
import { ask } from './partsEdit';
import { ReadingPop } from './ReadingPop';
import './reading-edit.css';
import './reading-grade.css';

interface Version {
  id: string;
  at: number;
  by: string;
  criteria: Criteria | null;
}
interface State {
  criteria: Criteria;
  isDefault: boolean;
  versions: Version[];
  serverModel: string;
}

const when = (at: number) => new Date(at).toLocaleString('vi-VN');
const normal = (c: Criteria) => {
  const r = checkCriteria(c);
  return JSON.stringify(r.ok ? r.value : c);
};
/** Phần của một mục, để biết mục đó đang theo mặc định hay đã sửa. */
const part = (c: Criteria, s: Section) =>
  JSON.stringify(
    s === 'write'
      ? [c.rules, c.levels, c.model]
      : s === 'genre'
        ? c.genres
        : s === 'score'
          ? c.score
          : c.question,
  );

export function DangBaiSettings() {
  const [st, setSt] = useState<State | null>(null);
  const [draft, setDraft] = useState<Criteria | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [section, setSection] = useState<Section>('score');
  const [trying, setTrying] = useState(false);
  /** Thẻ đang mở (một thẻ mỗi lúc); chưa bấm thì mở thẻ đầu. */
  const [open, setOpen] = useState<string | null>(null);
  const take = useCallback((s: State) => {
    setSt(s);
    setDraft(s.criteria);
  }, []);
  useEffect(() => {
    void api<State>('GET', '/sys/settings/reading').then((r) =>
      r.ok ? take(r.data) : setError(r.message),
    );
  }, [take]);
  const dirty = !!st && !!draft && normal(draft) !== normal(st.criteria);
  useLeaveGuard(dirty);

  if (!st || !draft)
    return (
      <div className="db" data-testid="sys-reading">
        {error ? (
          <p className="acc-warn" role="alert">
            {error}
          </p>
        ) : (
          <p className="acc-muted">Đang tải…</p>
        )}
      </div>
    );

  const checked = checkCriteria(draft);
  const put = async (body: object, done: string, next?: Criteria) => {
    setSaving(true);
    const r = await api<State>('PUT', '/sys/settings/reading', body);
    setSaving(false);
    if (!r.ok) return toast(r.message, 'error');
    setSt(r.data);
    setDraft(next ?? r.data.criteria);
    toast(done);
  };
  const save = async () => {
    if (!checked.ok) return toast(checked.error, 'warn');
    if (await ask('Lưu tiêu chí?', 'Áp cho mọi lần soạn, chấm, tạo câu hỏi từ lúc này.', 'Lưu'))
      await put({ criteria: checked.value }, 'Đã lưu tiêu chí.');
  };
  const reset = async () => {
    const name = SECTION_NAME[section];
    if (
      await ask(
        `Đưa mục "${name}" về tiêu chí mặc định?`,
        'Chỉ mục này đổi và được lưu ngay. Bản đang dùng vẫn nằm trong "Bản cũ".',
        'Dùng mặc định',
      )
    )
      // Phần đang sửa ở mục khác giữ nguyên, chưa lưu.
      await put({ section }, `Mục "${name}" đã về mặc định.`, withDefault(draft, section));
  };
  const reuse = async (v: Version) => {
    const lose = dirty ? ' Phần đang sửa chưa lưu sẽ mất.' : '';
    if (
      await ask('Dùng lại bản này?', `Bản ngày ${when(v.at)} thành bản đang dùng.${lose}`, 'Dùng')
    )
      await put({ criteria: v.criteria }, 'Đã dùng lại bản cũ.');
  };
  const atDefault = part(st.criteria, section) === part(DEFAULT_CRITERIA, section);
  const older = st.versions.slice(1);

  return (
    <div className="db" data-testid="sys-reading">
      <nav className="db-tree" aria-label="Dạng bài">
        <b className="db-tree__head">Reading</b>
        {SECTIONS.map((s) => (
          <button
            key={s}
            type="button"
            className="db-tree__item"
            aria-current={section === s ? 'true' : undefined}
            data-testid={`sys-reading-section-${s}`}
            onClick={() => {
              setSection(s);
              setOpen(null);
              setTrying(false);
            }}
          >
            {SECTION_NAME[s]}
          </button>
        ))}
        <span className="db-tree__soon">Audio (sau)</span>
        <span className="db-tree__soon">Video (sau)</span>
      </nav>
      <div className="db-main">
        <header className="db-head">
          <b className="rd-title">{SECTION_NAME[section]}</b>
          <span className="acc-muted" data-testid="sys-reading-state">
            Đang dùng bản {atDefault ? 'mặc định' : 'đã sửa'}
            {dirty ? ' · chưa lưu' : ''}
          </span>
          <span className="aud-grow" />
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={saving || (atDefault && part(draft, section) === part(st.criteria, section))}
            data-testid="sys-reading-default"
            onClick={() => void reset()}
          >
            Tiêu chí mặc định
          </button>
          <ReadingPop
            face={`Bản cũ (${older.length})`}
            name="Bản cũ"
            align="right"
            button={{
              className: 'ui-btn ui-btn--line',
              disabled: !older.length,
              'data-testid': 'sys-reading-versions',
            }}
          >
            {(close) => (
              <ol className="db-versions">
                {older.map((v) => (
                  <li key={v.id}>
                    <span>
                      {when(v.at)} · {v.by}
                      {v.criteria ? '' : ' · mặc định'}
                    </span>
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      disabled={saving}
                      data-testid="sys-reading-reuse"
                      onClick={() => {
                        close();
                        void reuse(v);
                      }}
                    >
                      Dùng lại bản này
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </ReadingPop>
          <button
            type="button"
            className="ui-btn ui-btn--soft"
            aria-pressed={trying}
            data-testid="sys-reading-try-open"
            onClick={() => setTrying((v) => !v)}
          >
            Thử
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!dirty || !checked.ok || saving}
            data-testid="sys-reading-save"
            onClick={() => void save()}
          >
            {saving ? 'Đang lưu…' : 'Lưu'}
          </button>
        </header>
        <div className="db-body">
          {!checked.ok && (
            <p className="aud-error" role="alert">
              {checked.error}
            </p>
          )}
          {trying && (
            <DangBaiTry
              key={section}
              section={section}
              saved={st.criteria}
              draft={checked.ok ? checked.value : null}
            />
          )}
          {section === 'write' && (
            <Write draft={draft} setDraft={setDraft} serverModel={st.serverModel} />
          )}
          {section === 'genre' && (
            <Genres
              draft={draft}
              setDraft={setDraft}
              saved={new Set(st.criteria.genres.map((g) => g.id))}
              open={open ?? draft.genres[0]?.id ?? ''}
              setOpen={setOpen}
            />
          )}
          {section === 'score' && (
            <Score
              score={draft.score}
              set={(score) => setDraft({ ...draft, score })}
              open={open ?? 'c1'}
              setOpen={setOpen}
            />
          )}
          {section === 'question' && (
            <Question q={draft.question} set={(question) => setDraft({ ...draft, question })} />
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="rd-field">
      <span className="rd-field__label">{label}</span>
      {children}
    </label>
  );
}

function Locked({ rules }: { rules: string[] }) {
  return (
    <div className="db-locked" data-testid="sys-reading-locked">
      <b>Phần khóa (xem được, không sửa)</b>
      <ul>
        {rules.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );
}

/** Thẻ mở / thu gọn. */
function Fold({
  id,
  title,
  state,
  open,
  setOpen,
  children,
}: {
  id: string;
  title: string;
  state?: string;
  open: string;
  setOpen: (v: string) => void;
  children: ReactNode;
}) {
  const on = open === id;
  return (
    <section className="db-card" data-open={on} data-testid={`db-card-${id}`}>
      <button
        type="button"
        className="db-card__head"
        aria-expanded={on}
        onClick={() => setOpen(on ? '' : id)}
      >
        <b>{title}</b>
        <span className="acc-muted">
          {state === 'Ẩn' || (state && on) ? `${state} · ` : ''}
          {on ? 'Thu gọn ▴' : 'Mở ▾'}
        </span>
      </button>
      {on && <div className="db-card__body">{children}</div>}
    </section>
  );
}

function Write({
  draft,
  setDraft,
  serverModel,
}: {
  draft: Criteria;
  setDraft: (c: Criteria) => void;
  serverModel: string;
}) {
  const row = (level: ComposeLevel, v: Partial<LevelRule>) =>
    setDraft({
      ...draft,
      levels: draft.levels.map((l) => (l.level === level ? { ...l, ...v } : l)),
    });
  const pair = (l: LevelRule, key: 'words' | 'per', name: string) => (
    <span className="rd-pair">
      {[0, 1].map((i) => (
        <input
          key={i}
          className="ui-input"
          type="number"
          min={1}
          aria-label={`${name} ${i ? 'cao nhất' : 'thấp nhất'} của cấp ${l.level}`}
          value={l[key][i] || ''}
          onChange={(e) => {
            const next: [number, number] = [...l[key]];
            next[i] = Number(e.target.value);
            row(l.level, { [key]: next });
          }}
        />
      ))}
    </span>
  );
  return (
    <>
      <Field label={`Quy tắc chung (${draft.rules.length} / ${RULES_MAX})`}>
        <textarea
          className="ui-input db-area"
          rows={9}
          maxLength={RULES_MAX}
          value={draft.rules}
          data-testid="sys-reading-rules"
          onChange={(e) => setDraft({ ...draft, rules: e.target.value })}
        />
      </Field>
      <div className="rd-table">
        <table>
          <thead>
            <tr>
              <th>Cấp</th>
              <th>Số từ</th>
              <th>Từ mỗi câu</th>
              <th>Ngữ pháp tối đa (cộng dồn)</th>
              <th>Bố cục</th>
            </tr>
          </thead>
          <tbody>
            {draft.levels.map((l) => (
              <tr key={l.level}>
                <th scope="row">{l.level}</th>
                <td>{pair(l, 'words', 'Số từ')}</td>
                <td>{pair(l, 'per', 'Số từ mỗi câu')}</td>
                {(['grammar', 'layout'] as const).map((k) => (
                  <td key={k}>
                    <textarea
                      className="ui-input db-area"
                      rows={2}
                      aria-label={`${k === 'grammar' ? 'Ngữ pháp' : 'Bố cục'} của cấp ${l.level}`}
                      value={l[k]}
                      onChange={(e) => row(l.level, { [k]: e.target.value })}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Field label={`Mô hình viết bài (trống thì theo máy chủ: ${serverModel})`}>
        <input
          className="ui-input"
          maxLength={80}
          value={draft.model}
          data-testid="sys-reading-model"
          onChange={(e) => setDraft({ ...draft, model: e.target.value })}
        />
      </Field>
      <Locked rules={LOCKED_RULES} />
    </>
  );
}

function Genres({
  draft,
  setDraft,
  saved,
  open,
  setOpen,
}: {
  draft: Criteria;
  setDraft: (c: Criteria) => void;
  saved: Set<string>;
  open: string;
  setOpen: (v: string) => void;
}) {
  const genre = (gid: string, v: Partial<Genre>) =>
    setDraft({ ...draft, genres: draft.genres.map((g) => (g.id === gid ? { ...g, ...v } : g)) });
  return (
    <>
      {draft.genres.map((g, i) => (
        <Fold
          key={g.id}
          id={g.id}
          title={g.name || 'Thể loại mới'}
          state={g.hidden ? 'Ẩn' : 'Hiện'}
          open={open}
          setOpen={setOpen}
        >
          <div data-testid="sys-reading-genre" className="db-card__fields">
            <Field label="Tên">
              <input
                className="ui-input"
                aria-label={`Tên thể loại ${i + 1}`}
                maxLength={80}
                value={g.name}
                onChange={(e) => genre(g.id, { name: e.target.value })}
              />
            </Field>
            <Field label="Bố cục đoạn thân">
              <textarea
                className="ui-input db-area"
                rows={2}
                aria-label={`Bố cục đoạn thân của thể loại ${i + 1}`}
                maxLength={600}
                value={g.layout}
                onChange={(e) => genre(g.id, { layout: e.target.value })}
              />
            </Field>
            <div className="db-grid">
              <Field label="Yếu tố bắt buộc (mỗi dòng một yếu tố; trống thì bỏ chấm 4a)">
                <textarea
                  className="ui-input db-area"
                  rows={4}
                  data-testid="sys-reading-elements"
                  value={g.elements.join('\n')}
                  onChange={(e) => genre(g.id, { elements: e.target.value.split('\n') })}
                />
              </Field>
              <Field label="Gợi ý câu hỏi về thể loại">
                <textarea
                  className="ui-input db-area"
                  rows={4}
                  maxLength={600}
                  data-testid="sys-reading-hints"
                  value={g.hints}
                  onChange={(e) => genre(g.id, { hints: e.target.value })}
                />
              </Field>
            </div>
            <p className="acc-row">
              <label className="acc-row">
                <input
                  type="checkbox"
                  checked={!!g.hidden}
                  onChange={(e) => genre(g.id, { hidden: e.target.checked ? true : undefined })}
                />
                Ẩn
              </label>
              {!saved.has(g.id) && (
                <button
                  type="button"
                  className="ui-btn ui-btn--danger-line"
                  onClick={() =>
                    void ask('Xóa thể loại chưa lưu?', g.name || 'Thể loại mới').then(
                      (ok) =>
                        ok &&
                        setDraft({ ...draft, genres: draft.genres.filter((x) => x.id !== g.id) }),
                    )
                  }
                >
                  Xóa…
                </button>
              )}
            </p>
          </div>
        </Fold>
      ))}
      <button
        type="button"
        className="db-add"
        disabled={draft.genres.length >= GENRES_MAX}
        data-testid="sys-reading-genre-add"
        onClick={() => {
          const id = newId('g');
          setDraft({
            ...draft,
            genres: [...draft.genres, { id, name: '', layout: '', elements: [], hints: '' }],
          });
          setOpen(id);
        }}
      >
        + Thêm thể loại (tối đa {GENRES_MAX})
      </button>
    </>
  );
}

function Score({
  score,
  set,
  open,
  setOpen,
}: {
  score: ScoreRules;
  set: (v: ScoreRules) => void;
  open: string;
  setOpen: (v: string) => void;
}) {
  const item = (key: 'items' | 'parts', id: string, v: Partial<ScoreItem>) =>
    set({ ...score, [key]: score[key].map((x) => (x.id === id ? { ...x, ...v } : x)) });
  const fields = (key: 'items' | 'parts', x: ScoreItem) => (
    <>
      <div className="db-grid">
        <Field label="Tên">
          <input
            className="ui-input"
            maxLength={80}
            value={x.name}
            data-testid={`db-name-${x.id}`}
            onChange={(e) => item(key, x.id, { name: e.target.value })}
          />
        </Field>
        <Field label="Mô tả">
          <input
            className="ui-input"
            maxLength={600}
            value={x.desc}
            onChange={(e) => item(key, x.id, { desc: e.target.value })}
          />
        </Field>
      </div>
      {x.bands && (
        <div className="db-grid db-grid--bands">
          {BANDS.map((b, i) => (
            <Field key={b} label={b}>
              <textarea
                className="ui-input db-area"
                rows={3}
                maxLength={600}
                value={x.bands![i]}
                onChange={(e) => {
                  const bands = [...x.bands!] as NonNullable<ScoreItem['bands']>;
                  bands[i] = e.target.value;
                  item(key, x.id, { bands });
                }}
              />
            </Field>
          ))}
        </div>
      )}
      {x.id !== 'c1' && (
        <label className="acc-row">
          <input
            type="checkbox"
            checked={!!x.hidden}
            data-testid={`db-hide-${x.id}`}
            onChange={(e) => item(key, x.id, { hidden: e.target.checked ? true : undefined })}
          />
          Ẩn (không tính điểm)
        </label>
      )}
    </>
  );
  const fixed = (id: string) => (FIXED_ITEMS as readonly string[]).includes(id);
  const num = (group: 'pass' | 'fail', key: string, label: string) => (
    <input
      className="ui-input db-num"
      type="number"
      min={1}
      max={10}
      step={0.5}
      aria-label={label}
      data-testid={`db-${group}-${key}`}
      value={(score.labels[group] as Record<string, number>)[key] || ''}
      onChange={(e) =>
        set({
          ...score,
          labels: {
            ...score.labels,
            [group]: { ...score.labels[group], [key]: Number(e.target.value) },
          },
        })
      }
    />
  );
  return (
    <>
      {score.items.map((x, i) => (
        <Fold
          key={x.id}
          id={x.id}
          title={`${i + 1}. ${x.name || 'Tiêu chí mới'}${x.id === GOAL ? ' · 4a, 4b, 4c' : ''}`}
          state={x.hidden ? 'Ẩn' : 'Hiện'}
          open={open}
          setOpen={setOpen}
        >
          {fields('items', x)}
          {x.id === GOAL &&
            score.parts.map((p, k) => (
              <fieldset className="db-part" key={p.id}>
                <legend>4{'abc'[k]}</legend>
                {fields('parts', p)}
              </fieldset>
            ))}
          {!fixed(x.id) && (
            <p className="acc-row">
              <button
                type="button"
                className="ui-btn ui-btn--danger-line"
                data-testid="db-item-drop"
                onClick={() =>
                  void ask(
                    `Xóa tiêu chí "${x.name || 'Tiêu chí mới'}"?`,
                    'Bấm "Lưu" để áp dụng.',
                  ).then(
                    (ok) =>
                      ok && set({ ...score, items: score.items.filter((v) => v.id !== x.id) }),
                  )
                }
              >
                Xóa…
              </button>
            </p>
          )}
        </Fold>
      ))}
      <button
        type="button"
        className="db-add"
        disabled={score.items.length >= MAIN_MAX}
        data-testid="db-item-add"
        onClick={() => {
          const id = newId('c');
          set({
            ...score,
            items: [...score.items, { id, name: '', desc: '', bands: ['', '', '', ''] }],
          });
          setOpen(id);
        }}
      >
        + Thêm tiêu chí (tối đa {MAIN_MAX})
      </button>
      <div className="db-labels">
        <b>Nhãn</b>
        <span>
          <b>Đạt:</b> chung ≥ {num('pass', 'avg', 'Đạt: điểm chung')} chính xác ≥{' '}
          {num('pass', 'accuracy', 'Đạt: chính xác')} không tiêu chí &lt;{' '}
          {num('pass', 'floor', 'Đạt: sàn')}
        </span>
        <span>
          <b>Chưa đạt:</b> chính xác &lt; {num('fail', 'accuracy', 'Chưa đạt: chính xác')} hoặc có
          tiêu chí &lt; {num('fail', 'floor', 'Chưa đạt: sàn')}
        </span>
      </div>
      <Locked rules={LOCKED_SCORE} />
    </>
  );
}

function Question({ q, set }: { q: QuestionRules; set: (v: QuestionRules) => void }) {
  const ROLES = [
    ['overview', 'Câu đầu: Tổng quan'],
    ['detail', 'Câu giữa: Chi tiết'],
    ['critical', 'Câu cuối: Phản biện'],
  ] as const;
  const LEVELS = [
    ['easy', 'Độ khó: Dễ'],
    ['medium', 'Độ khó: Vừa'],
    ['hard', 'Độ khó: Khó'],
  ] as const;
  const TRIALS = [
    ['low', 'Pre A1, A1'],
    ['high', 'A2 – C1'],
  ] as const;
  return (
    <>
      <Field label="Quy tắc viết câu hỏi">
        <textarea
          className="ui-input db-area db-area--long"
          rows={9}
          maxLength={QUESTION_RULES_MAX}
          value={q.rules}
          data-testid="db-question-rules"
          onChange={(e) => set({ ...q, rules: e.target.value })}
        />
      </Field>
      <div className="db-grid">
        {ROLES.map(([k, label]) => (
          <Field key={k} label={label}>
            <textarea
              className="ui-input db-area"
              rows={2}
              maxLength={600}
              value={q.roles[k]}
              onChange={(e) => set({ ...q, roles: { ...q.roles, [k]: e.target.value } })}
            />
          </Field>
        ))}
      </div>
      <div className="db-grid">
        {LEVELS.map(([k, label]) => (
          <Field key={k} label={label}>
            <textarea
              className="ui-input db-area"
              rows={2}
              maxLength={600}
              value={q.difficulty[k]}
              onChange={(e) => set({ ...q, difficulty: { ...q.difficulty, [k]: e.target.value } })}
            />
          </Field>
        ))}
      </div>
      <div className="db-labels">
        <b>Số câu hỏi thử khi chấm</b>
        {TRIALS.map(([k, label]) => (
          <span key={k}>
            <b>{label}:</b>{' '}
            {(['count', 'genre'] as const).map((f) => (
              <span key={f}>
                {f === 'genre' ? ' câu, trong đó về thể loại ' : ''}
                <input
                  className="ui-input db-num"
                  type="number"
                  min={f === 'count' ? 1 : 0}
                  max={10}
                  aria-label={`${label}: ${f === 'count' ? 'số câu' : 'câu về thể loại'}`}
                  data-testid={`db-trial-${k}-${f}`}
                  value={q.trial[k][f]}
                  onChange={(e) =>
                    set({
                      ...q,
                      trial: { ...q.trial, [k]: { ...q.trial[k], [f]: Number(e.target.value) } },
                    })
                  }
                />
              </span>
            ))}
          </span>
        ))}
      </div>
      <Locked rules={LOCKED_QUESTION} />
    </>
  );
}

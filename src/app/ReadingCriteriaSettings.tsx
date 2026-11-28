// Cài đặt › Soạn bài đọc (SPEC §11.7, §15; chỉ Admin): quy tắc chung, thể loại, bảng cấp, mô hình viết bài, phần khóa,
// "Thử" hai bản cạnh nhau, 20 bản gần nhất.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../core/apiClient';
import {
  checkByCode,
  checkCriteria,
  COMPOSE_LEVELS,
  DEFAULT_CRITERIA,
  GENRES_MAX,
  LOCKED_RULES,
  RULES_MAX,
  TRY_MAX,
  type ComposeLevel,
  type Criteria,
  type Genre,
  type LevelRule,
  type Review,
} from '../core/readingCompose';
import { newId } from '../core/ids';
import { toast } from '../ui/overlay';
import { useAccount } from './accountState';
import { useLeaveGuard } from './leaveGuard';
import { Badge, Card } from './OpsKit';
import { ask, Running, useService } from './partsEdit';
import { ReadingCheck } from './ReadingCheck';
import './reading-edit.css';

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
interface Tried {
  text: string;
  missing: string[];
  review: Review | null;
}

const when = (at: number) => new Date(at).toLocaleString('vi-VN');

export function ReadingCriteriaSettings() {
  const [st, setSt] = useState<State | null>(null);
  const [draft, setDraft] = useState<Criteria | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const take = useCallback((s: State) => {
    setSt(s);
    setDraft(s.criteria);
  }, []);
  useEffect(() => {
    void api<State>('GET', '/sys/settings/reading').then((r) =>
      r.ok ? take(r.data) : setError(r.message),
    );
  }, [take]);
  const dirty = !!st && !!draft && JSON.stringify(draft) !== JSON.stringify(st.criteria);
  useLeaveGuard(dirty);

  if (!st || !draft)
    return (
      <Card title="Soạn bài đọc">
        {error ? (
          <p className="acc-warn" role="alert">
            {error}
          </p>
        ) : (
          <p className="acc-muted">Đang tải…</p>
        )}
      </Card>
    );

  const checked = checkCriteria(draft);
  const put = async (criteria: Criteria | null, done: string) => {
    setSaving(true);
    const r = await api<State>('PUT', '/sys/settings/reading', { criteria });
    setSaving(false);
    if (!r.ok) return toast(r.message, 'error');
    take(r.data);
    toast(done);
  };
  const lose = dirty ? ' Phần đang sửa chưa lưu sẽ mất.' : '';
  const save = async () => {
    if (!checked.ok) return toast(checked.error, 'warn');
    if (await ask('Lưu tiêu chí soạn bài?', 'Áp cho mọi bài soạn từ lúc này.', 'Lưu'))
      await put(checked.value, 'Đã lưu tiêu chí.');
  };
  const reset = async () => {
    if (await ask('Về mặc định?', `Tiêu chí trở lại bản mặc định.${lose}`, 'Về mặc định'))
      await put(null, 'Đã về mặc định.');
  };
  const reuse = async (v: Version) => {
    if (
      await ask('Dùng lại bản này?', `Bản ngày ${when(v.at)} thành bản đang dùng.${lose}`, 'Dùng')
    )
      await put(v.criteria, 'Đã dùng lại bản cũ.');
  };

  const genre = (gid: string, v: Partial<Genre>) =>
    setDraft({ ...draft, genres: draft.genres.map((g) => (g.id === gid ? { ...g, ...v } : g)) });
  const row = (level: ComposeLevel, v: Partial<LevelRule>) =>
    setDraft({
      ...draft,
      levels: draft.levels.map((l) => (l.level === level ? { ...l, ...v } : l)),
    });
  const saved = new Set(st.criteria.genres.map((g) => g.id));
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
      <Card title="Soạn bài đọc" testId="sys-reading">
        <p className="acc-row">
          <Badge tone={st.isDefault ? 'ok' : 'warn'}>
            {st.isDefault ? 'Đang dùng mặc định' : 'Đang dùng bản đã sửa'}
          </Badge>
          <span className="acc-muted">Chỉ áp cho bài soạn sau khi lưu.</span>
        </p>
        <label className="acc-field">
          <span>
            Quy tắc chung ({draft.rules.length} / {RULES_MAX})
          </span>
          <textarea
            className="ui-input rd-original"
            maxLength={RULES_MAX}
            value={draft.rules}
            data-testid="sys-reading-rules"
            onChange={(e) => setDraft({ ...draft, rules: e.target.value })}
          />
        </label>
        <b>Thể loại (tối đa {GENRES_MAX})</b>
        <ol className="rd-materials">
          {draft.genres.map((g, i) => (
            <li key={g.id} data-testid="sys-reading-genre">
              <p className="acc-row">
                <input
                  className="ui-input rd-grow"
                  aria-label={`Tên thể loại ${i + 1}`}
                  maxLength={80}
                  value={g.name}
                  onChange={(e) => genre(g.id, { name: e.target.value })}
                />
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
              <textarea
                className="ui-input rd-links"
                rows={2}
                aria-label={`Bố cục đoạn thân của thể loại ${i + 1}`}
                placeholder="Bố cục đoạn thân"
                maxLength={600}
                value={g.layout}
                onChange={(e) => genre(g.id, { layout: e.target.value })}
              />
            </li>
          ))}
        </ol>
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={draft.genres.length >= GENRES_MAX}
            data-testid="sys-reading-genre-add"
            onClick={() =>
              setDraft({
                ...draft,
                genres: [...draft.genres, { id: newId('g'), name: '', layout: '' }],
              })
            }
          >
            Thêm thể loại
          </button>
        </p>
        <b>Theo cấp</b>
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
                  <td>
                    <textarea
                      className="ui-input rd-links"
                      rows={2}
                      aria-label={`Ngữ pháp của cấp ${l.level}`}
                      value={l.grammar}
                      onChange={(e) => row(l.level, { grammar: e.target.value })}
                    />
                  </td>
                  <td>
                    <textarea
                      className="ui-input rd-links"
                      rows={2}
                      aria-label={`Bố cục của cấp ${l.level}`}
                      value={l.layout}
                      onChange={(e) => row(l.level, { layout: e.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <label className="acc-field">
          <span>Mô hình viết bài (trống thì theo máy chủ: {st.serverModel})</span>
          <input
            className="ui-input"
            maxLength={80}
            value={draft.model}
            data-testid="sys-reading-model"
            onChange={(e) => setDraft({ ...draft, model: e.target.value })}
          />
        </label>
        <div className="rd-check__list" data-testid="sys-reading-locked">
          <b>Phần khóa (xem được, không sửa)</b>
          <ul>
            {LOCKED_RULES.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        {!checked.ok && (
          <p className="aud-error" role="alert">
            {checked.error}
          </p>
        )}
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--primary"
            disabled={!dirty || !checked.ok || saving}
            data-testid="sys-reading-save"
            onClick={() => void save()}
          >
            {saving ? 'Đang lưu…' : 'Lưu'}
          </button>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={saving || (st.isDefault && !dirty)}
            data-testid="sys-reading-default"
            onClick={() => void reset()}
          >
            Về mặc định
          </button>
        </p>
      </Card>
      <TryCard saved={st.criteria} draft={checked.ok ? checked.value : null} />
      {st.versions.length > 0 && (
        <Card title="Các bản gần nhất" testId="sys-reading-versions">
          <ol className="rd-materials">
            {st.versions.map((v, i) => (
              <li key={v.id}>
                <p className="acc-row">
                  <span>
                    {when(v.at)} · {v.by}
                    {v.criteria ? '' : ' · mặc định'}
                  </span>
                  <span className="aud-grow" />
                  {i === 0 ? (
                    <Badge tone="ok">Đang dùng</Badge>
                  ) : (
                    <button
                      type="button"
                      className="ui-btn ui-btn--line"
                      disabled={saving}
                      data-testid="sys-reading-reuse"
                      onClick={() => void reuse(v)}
                    >
                      Dùng lại bản này
                    </button>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </>
  );
}

/** "Thử": tư liệu mẫu qua bản đang dùng và bản đang sửa, hiện cạnh nhau; không lưu vào bài nào. */
function TryCard({ saved, draft }: { saved: Criteria; draft: Criteria | null }) {
  const account = useAccount();
  const user = account.status === 'in' ? account.me.user.id : '';
  const { busy, call, cancel } = useService<'try'>(user);
  const [text, setText] = useState('');
  const [level, setLevel] = useState<ComposeLevel>('A2');
  const [genre, setGenre] = useState('info');
  const [result, setResult] = useState<{
    now: Tried | null;
    next: Tried;
    rules: [Criteria, Criteria];
    level: ComposeLevel;
    text: string;
  } | null>(null);
  const genres = (draft ?? DEFAULT_CRITERIA).genres.filter((g) => !g.hidden);
  const genreId = genres.some((g) => g.id === genre) ? genre : (genres[0]?.id ?? 'info');
  const run = () => {
    if (!draft) return;
    const rules: [Criteria, Criteria] = [saved, draft];
    // Thể loại vừa thêm chưa có ở bản đang dùng: chỉ chạy bản đang sửa.
    const known = saved.genres.some((g) => g.id === genreId && !g.hidden);
    const one = async (criteria: Criteria | null, signal: AbortSignal) => {
      const r = await api<Tried>(
        'POST',
        '/sys/settings/reading/try',
        { text, level, genre: genreId, criteria },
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
  const side = (title: string, t: Tried, rules: Criteria) => {
    const code = checkByCode(
      t.text,
      [{ name: 'Mẫu', text: result!.text }],
      rules.levels[COMPOSE_LEVELS.indexOf(result!.level)],
    );
    return (
      <section className="rd-pane" aria-label={title}>
        <p className="acc-row">
          <b>{title}</b>
          <span className="acc-muted">
            {code.words} từ · trung bình {code.per} từ mỗi câu
          </span>
        </p>
        <textarea className="ui-input rd-original" aria-label={title} readOnly value={t.text} />
        <ReadingCheck code={code} review={t.review} missing={t.missing} names={['Mẫu']} />
      </section>
    );
  };
  return (
    <Card title="Thử" testId="sys-reading-try">
      <label className="acc-field">
        <span>
          Tư liệu mẫu ({text.length} / {TRY_MAX})
        </span>
        <textarea
          className="ui-input rd-original"
          maxLength={TRY_MAX}
          value={text}
          data-testid="sys-reading-sample"
          onChange={(e) => setText(e.target.value)}
        />
      </label>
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
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={busy !== null || !text.trim() || !draft}
          data-testid="sys-reading-run"
          onClick={run}
        >
          Thử
        </button>
        {busy === 'try' && (
          <Running tid="sys-reading" text="Đang soạn hai bản…" onCancel={cancel} />
        )}
      </p>
      {result && (
        <div className="rd-two">
          {result.now ? (
            side('Bản đang dùng', result.now, result.rules[0])
          ) : (
            <p className="acc-muted">Bản đang dùng chưa có thể loại này.</p>
          )}
          {side('Bản đang sửa', result.next, result.rules[1])}
        </div>
      )}
    </Card>
  );
}

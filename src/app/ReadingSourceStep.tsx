// Bước 1 của Reading (SPEC §11.7). Màn 1 "Tư liệu → Soạn bài đọc" khi chưa có bản soạn; màn 2 khi đã có bản xem
// trước hoặc bài đọc: thanh "Cách soạn", bản đọc ("Xem đánh dấu / Sửa chữ"), thẻ "Đánh giá" và "Tư liệu"; "Soạn và
// chấm bài", "Chấm bài", "Viết lại"; Nguồn ghi cuối bài.
import { useEffect, useRef, useState } from 'react';
import {
  checkByCode,
  COMPOSE_LEVELS,
  DEFAULT_CRITERIA,
  FOCUS_MAX,
  warningCount,
  wordsShown,
  type ComposeLevel,
  type Review,
  type SourceText,
} from '../core/readingCompose';
import {
  isOld,
  quotedKeys,
  scoreText,
  targetList,
  totalText,
  type GradeView,
} from '../core/readingGrade';
import {
  bodyText,
  countWords,
  hasBody,
  marksIn,
  MATERIAL_NAME,
  MATERIAL_TOTAL,
  materialsLength,
  SOURCE_MAX,
  syncVocab,
  TEXT_MAX,
  textToBlocks,
  type Block,
  type Material,
} from '../core/readingKit';
import { autoSource } from '../core/readingSources';
import { newId } from '../core/ids';
import type { ReadingChoices } from '../core/serverLib';
import { toast } from '../ui/overlay';
import { takeSourceFocus } from './editEntry';
import { ask, Running } from './partsEdit';
import { ReadingCheck } from './ReadingCheck';
import { ReadingCompare, type Side } from './ReadingCompare';
import { PlanBar, ReadingMarked, type Plan } from './ReadingDraftView';
import { EvalPanel, GradeDialog, useChoices, type GradeChoice } from './ReadingEval';
import { ReadingMaterials } from './ReadingMaterials';
import type { ReadingStep } from './readingDraft';

/** Bản soạn chờ xác nhận: chữ nhiều dòng, sửa được (không lưu). */
export interface Preview {
  level: ComposeLevel;
  genre: string;
  focus: string;
  targets: string[];
  /** Mã các nguồn đã dùng, theo số thứ tự khi soạn. */
  used: string[];
  text: string;
  missing: string[];
  review: Review | null;
  /** Chữ lúc soát: sửa khác đi thì kết quả soát cũ không dùng. */
  reviewed: string;
  grade: GradeView | null;
}

const DEFAULTS: ReadingChoices = {
  genres: DEFAULT_CRITERIA.genres,
  levels: DEFAULT_CRITERIA.levels,
  score: DEFAULT_CRITERIA.score,
};

const asText = (list: Material[]): SourceText[] =>
  list.filter((m) => m.text.trim()).map((m) => ({ name: m.name, text: m.text }));
const warningsOf = (review: Review | null) =>
  review?.issues.map(({ sentence, kind }) => ({ sentence, kind })) ?? [];

export function ReadingSourceStep(
  p: ReadingStep & {
    preview: Preview | null;
    setPreview: (v: Preview | null) => void;
    /** Sang "2. Trình bày" để sửa chữ bài đọc. */
    goText: () => void;
  },
) {
  const { lib, id, draft, setDraft, service, ready, preview, setPreview, goText } = p;
  const { busy, call, cancel } = service;
  const idle = busy === null;
  const choices = useChoices(lib, DEFAULTS);
  const [level, setLevel] = useState<ComposeLevel>(
    preview?.level ?? (draft.bodyLevel as ComposeLevel | undefined) ?? 'A2',
  );
  const [genre, setGenre] = useState(preview?.genre ?? draft.genre ?? 'info');
  const [focus, setFocus] = useState(preview?.focus ?? draft.focus ?? '');
  const [targets, setTargets] = useState((preview?.targets ?? draft.targets ?? []).join('\n'));
  /** Nguồn bỏ chọn khi soạn (mặc định dùng tất cả). */
  const [off, setOff] = useState<string[]>([]);
  /** "Soạn lại từ đầu" / "+ Thêm nguồn": về màn 1 dù đã có bản. */
  const [redo, setRedo] = useState(false);
  const [mode, setMode] = useState<'mark' | 'edit'>('mark');
  const [tab, setTab] = useState<'grade' | 'source'>('grade');
  /** Hàng đang mở của bảng đánh giá. */
  const [row, setRow] = useState('');
  const [stage, setStage] = useState('');
  /** Nguồn đang xem / sửa ở thẻ "Tư liệu". */
  const [shown, setShown] = useState<{ id: string; edit: boolean } | null>(null);
  const [dialog, setDialog] = useState(false);
  /** "Viết lại": bản đang có và bản mới chờ chọn. */
  const [compare, setCompare] = useState<{ old: Side; next: Side; draft: Preview } | null>(null);
  /** Kết quả chấm của mục: bản đã lưu và các bản chờ lưu. */
  const [grades, setGrades] = useState<GradeView[]>([]);
  useEffect(() => {
    let stale = false;
    lib
      .readingGrades(id)
      .then((r) => {
        const had = [...(r.current ? [r.current] : []), ...r.pending];
        if (!stale) setGrades((g) => [...g, ...had]);
      })
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [lib, id]);
  const genreId = choices.genres.some((g) => g.id === genre)
    ? genre
    : (choices.genres[0]?.id ?? 'info');
  /** Độ dài đang áp cho cấp được chọn. */
  const levelRule = choices.levels.find((l) => l.level === level);
  const need = choices.genres.find((g) => g.id === genreId)?.elements ?? [];
  const source = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (takeSourceFocus(id)) source.current?.focus();
  }, [id]);

  const filled = draft.materials.filter((m) => m.text.trim());
  const picked = filled.filter((m) => !off.includes(m.id));
  const tooLong = materialsLength(draft.materials) > MATERIAL_TOTAL;
  const body = hasBody(draft.blocks);
  const first = redo || (!preview && !body);

  /** Soát lần hai; lỗi khi soát thì bản soạn vẫn còn. */
  const check = (next: Preview, list: Material[], signal: AbortSignal): Promise<Preview> =>
    lib
      .readingCheck(
        id,
        {
          sources: asText(list),
          sentences: checkByCode(next.text, asText(list), choices.levels[0]).sentences.map(
            (s) => s.text,
          ),
          genre: next.genre,
          focus: next.focus,
        },
        signal,
      )
      .then((r) => ({ ...next, review: r.review, reviewed: next.text }));
  /** Chấm một bản chữ; máy chủ lưu kết quả, bài đã lưu đúng bản này thì nhận. */
  const gradeOf = async (
    blocks: Block[],
    how: GradeChoice,
    sources: SourceText[],
    review: Review | null,
    signal: AbortSignal,
  ) => {
    const r = await lib.readingGrade(
      id,
      { ...how, blocks, sources, warnings: warningsOf(review) },
      signal,
    );
    // So "Điểm cũ" theo bản đang soạn ở màn này, không theo bản đã lưu.
    return { ...r.grade, oldText: false };
  };
  /** Soạn → soát → chấm, giữ từng chặng để lỗi giữa đường không mất bản soạn. */
  const finish = async (
    start: Preview,
    list: Material[],
    signal: AbortSignal,
    keep: (v: Preview) => void,
  ) => {
    keep(start);
    setStage('Đang soát bản soạn…');
    const checked = await check(start, list, signal);
    keep(checked);
    setStage('Đang chấm bài…');
    const grade = await gradeOf(
      textToBlocks(checked.text),
      checked,
      asText(list),
      checked.review,
      signal,
    );
    return { ...checked, grade };
  };
  const compose = () => {
    const list = picked;
    const want = {
      level,
      genre: genreId,
      focus: focus.trim(),
      targets: targetList(targets),
    };
    setStage('Đang soạn bài…');
    call(
      'compose',
      async (signal) => {
        const out = await lib.readingCompose(id, { sources: asText(list), ...want }, signal);
        const next: Preview = {
          ...want,
          used: list.map((m) => m.id),
          text: out.text,
          missing: out.missing,
          review: null,
          reviewed: '',
          grade: null,
        };
        return finish(next, list, signal, (v) => {
          if (signal.aborted) return;
          setPreview(v);
          setRedo(false);
          setMode('mark');
          setTab('grade');
          setRow('');
        });
      },
      setPreview,
    );
  };

  const used = preview
    ? preview.used
        .map((mid) => draft.materials.find((m) => m.id === mid))
        .filter((m): m is Material => !!m)
    : [];
  const rule = preview ? choices.levels[COMPOSE_LEVELS.indexOf(preview.level)] : null;
  const code = preview && rule ? checkByCode(preview.text, asText(used), rule) : null;
  const fresh = preview && preview.reviewed === preview.text ? preview.review : null;
  const blocks = preview ? (code?.blocks ?? []) : draft.blocks;
  const subject = preview
    ? { blocks, bodyLevel: preview.level, genre: preview.genre, targets: preview.targets }
    : draft;
  /** Kết quả đang hiện: đúng bản đang soạn, không có thì kết quả mới nhất (Điểm cũ). */
  const kept = preview
    ? preview.grade
    : (grades.find((g) => !isOld(g, subject)) ?? grades[0] ?? null);
  const grade: GradeView | null = kept ? { ...kept, oldText: isOld(kept, subject) } : null;
  const plan: Plan = preview
    ? preview
    : {
        level: draft.bodyLevel,
        genre: draft.genre,
        focus: draft.focus,
        targets: draft.targets,
      };
  const setPlan = (v: Plan) => {
    if (preview) setPreview({ ...preview, ...(v as Partial<Preview>) });
    else
      setDraft((d) => {
        const { level: l, ...rest } = v;
        return { ...d, ...rest, ...(l ? { bodyLevel: l } : {}) };
      });
  };
  const sources = preview ? used : filled;

  const recheck = () => {
    if (!preview) return;
    setStage('Đang soát bản soạn…');
    call('compose', (signal) => check(preview, used, signal), setPreview);
  };

  /** Chấm bản đang hiện. */
  const runGrade = (how: GradeChoice) => {
    setDialog(false);
    setStage('Đang chấm bài…');
    const now = preview ? { ...preview, ...how, level: how.level as ComposeLevel } : null;
    if (now) setPreview(now);
    else
      setDraft((d) => ({
        ...d,
        bodyLevel: how.level,
        genre: how.genre,
        targets: how.targets.length ? how.targets : undefined,
      }));
    call(
      'compose',
      (signal) => gradeOf(blocks, how, asText(sources), fresh, signal),
      (g) => {
        if (now) setPreview({ ...now, grade: g });
        else setGrades((list) => [g, ...list]);
      },
    );
  };
  const askGrade = () => {
    if (grade && plan.level && plan.genre)
      runGrade({ level: plan.level, genre: plan.genre, targets: plan.targets ?? [] });
    else setDialog(true);
  };

  const rewrite = (note: string) => {
    if (!grade) return;
    const how = { level: grade.level, genre: grade.genre, targets: grade.targets };
    const list = sources;
    setStage('Đang viết lại…');
    call(
      'compose',
      async (signal) => {
        const out = await lib.readingRewrite(
          id,
          { sources: asText(list), blocks, ...how, focus: plan.focus ?? '', note },
          signal,
        );
        const next: Preview = {
          ...how,
          level: how.level as ComposeLevel,
          focus: plan.focus ?? '',
          used: list.map((m) => m.id),
          text: out.text,
          missing: out.missing,
          review: null,
          reviewed: '',
          grade: null,
        };
        return finish(next, list, signal, () => undefined);
      },
      (v) =>
        setCompare({
          old: { blocks, grade },
          next: { blocks: textToBlocks(v.text), grade: v.grade! },
          draft: v,
        }),
    );
  };

  /** Đặt bài đọc; đang có bài thì hỏi, nêu rõ phần bị ảnh hưởng. */
  const apply = async (text: string, how: Plan, from: Material[], adapted: boolean) => {
    const next = textToBlocks(text);
    if (!next.length) return toast('Bài đang trống.', 'warn');
    if (bodyText(next).length > TEXT_MAX) return toast(`Bài đọc tối đa ${TEXT_MAX} ký tự.`, 'warn');
    if (body) {
      const hidden = draft.blocks.some((b) =>
        marksIn(b.runs.map((r) => r.t).join('')).some((m) => m.kind === 'hidden'),
      );
      const lost = [
        draft.vocab.length ? 'từ mới' : '',
        hidden ? 'từ ẩn' : '',
        draft.images.length ? `${draft.images.length} ảnh minh họa` : '',
      ].filter(Boolean);
      const effects = [
        draft.audio ? 'Âm sẽ không còn khớp.' : '',
        lost.length ? `Bị bỏ: ${lost.join(', ')} của bản cũ.` : '',
        draft.quiz.some((q) => q.evidence?.length) ? 'Câu dẫn chứng cần chọn lại.' : '',
        draft.quiz.length ? 'Câu hỏi được giữ.' : '',
      ].filter(Boolean);
      const ok = await ask(
        'Thay bài đọc đang có?',
        effects.join(' ') || 'Bài đọc hiện tại được thay.',
        'Thay bài đọc',
      );
      if (!ok) return;
    }
    setDraft((d) => ({
      ...d,
      blocks: next,
      images: [],
      bodyLevel: how.level,
      genre: how.genre,
      focus: how.focus || undefined,
      targets: how.targets?.length ? how.targets : undefined,
      source: d.source.trim() ? d.source : autoSource(from, adapted).slice(0, SOURCE_MAX),
      vocab: syncVocab(next, [], () => newId('v')),
    }));
    setPreview(null);
    setCompare(null);
    setRedo(false);
    toast('Đã đặt bài đọc. Sửa chữ, từ mới, quiz ở "2. Trình bày".');
    goText();
    return true;
  };
  const applyPreview = async () => {
    if (!preview || !code) return;
    const n = warningCount(code, fresh, preview.missing);
    const note = [
      n ? `Bản soạn còn ${n} cảnh báo.` : '',
      fresh ? '' : 'Bản này chưa được AI soát.',
    ].filter(Boolean);
    if (note.length && !(await ask('Dùng bản soạn này?', note.join(' '), 'Vẫn dùng'))) return;
    const { grade: g } = preview;
    if ((await apply(preview.text, preview, used, true)) && g) setGrades((list) => [g, ...list]);
  };
  const takeNew = async () => {
    if (!compare) return;
    const v = compare.draft;
    if (preview) {
      setPreview(v);
      setCompare(null);
    } else if (await apply(v.text, v, sources, true)) {
      if (v.grade) setGrades((list) => [v.grade!, ...list]);
    }
  };

  const running = busy === 'compose' && (
    <p className="acc-row">
      <Running tid="reading" text={stage} onCancel={cancel} />
    </p>
  );
  const sourceField = (
    <label className="rd-field rd-field--end">
      <span className="rd-field__label">Nguồn ghi cuối bài (để trống thì tự điền)</span>
      <input
        ref={source}
        className="ui-input"
        maxLength={SOURCE_MAX}
        placeholder="Tên báo, địa chỉ, ngày đăng"
        value={draft.source}
        data-testid="reading-source"
        onChange={(e) =>
          setDraft((d) => ({ ...d, source: e.target.value.replace(/[\r\n]+/g, ' ') }))
        }
      />
    </label>
  );

  if (first)
    return (
      <>
        <section className="rd-block rd-block--main" aria-label="Tư liệu">
          <ReadingMaterials
            {...p}
            off={off}
            setOff={setOff}
            onUse={(m) => void apply(m.text, { level: m.level }, [m], false)}
          />
        </section>
        <aside className="rd-block rd-block--side" aria-label="Soạn bài đọc">
          <p className="acc-row">
            <b className="rd-title">Soạn bài đọc</b>
            <span className="aud-grow" />
            {redo && (preview || body) && (
              <button
                type="button"
                className="ui-btn rd-flat"
                data-testid="reading-back-draft"
                onClick={() => setRedo(false)}
              >
                {preview ? 'Về bản xem trước' : 'Về bài đọc'}
              </button>
            )}
          </p>
          <div className="rd-field">
            <span className="rd-field__label">Cấp</span>
            <div className="rd-seg" role="radiogroup" aria-label="Cấp của bài">
              {choices.levels.map((t) => (
                <button
                  key={t.level}
                  type="button"
                  role="radio"
                  aria-checked={level === t.level}
                  className="rd-seg__item"
                  data-testid={`reading-to-${t.level.replace(' ', '')}`}
                  onClick={() => setLevel(t.level)}
                >
                  {t.level}
                </button>
              ))}
            </div>
            {levelRule && (
              <span className="rd-field__label" data-testid="reading-level-rule">
                {wordsShown(levelRule)} từ · {levelRule.per[0]}–{levelRule.per[1]} từ mỗi câu
              </span>
            )}
          </div>
          <label className="rd-field">
            <span className="rd-field__label">Thể loại</span>
            <select
              className="ui-input"
              value={genreId}
              data-testid="reading-genre"
              onChange={(e) => setGenre(e.target.value)}
            >
              {choices.genres.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          {need.length > 0 && (
            <p className="rd-need" data-testid="reading-need">
              Bài cần có: {need.join(' · ')}
            </p>
          )}
          <label className="rd-field">
            <span className="rd-field__label">Trọng tâm (không bắt buộc)</span>
            <input
              className="ui-input"
              maxLength={FOCUS_MAX}
              value={focus}
              data-testid="reading-focus"
              data-own-undo
              onChange={(e) => setFocus(e.target.value)}
            />
          </label>
          <label className="rd-field">
            <span className="rd-field__label">
              Từ / cấu trúc cần học (không bắt buộc, mỗi dòng một mục)
            </span>
            <textarea
              className="ui-input ev-area"
              rows={3}
              value={targets}
              data-testid="reading-targets"
              data-own-undo
              onChange={(e) => setTargets(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="ui-btn ui-btn--primary rd-run"
            disabled={!idle || !ready || !picked.length || tooLong}
            data-testid="reading-compose"
            onClick={compose}
          >
            Soạn và chấm bài
          </button>
          {running}
          {sourceField}
        </aside>
      </>
    );

  const words = countWords(bodyText(blocks));
  const per = code?.per;
  const focused = grade?.rows.find((r) => r.id === row)?.quote;
  return (
    <div className="rd-col">
      <PlanBar
        plan={plan}
        choices={choices}
        set={setPlan}
        actions={
          <>
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!idle}
              data-testid="reading-redo"
              onClick={() => setRedo(true)}
            >
              Soạn lại từ đầu
            </button>
            {preview && (
              <button
                type="button"
                className="ui-btn ui-btn--primary"
                disabled={!idle}
                data-testid="reading-use-preview"
                onClick={() => void applyPreview()}
              >
                Dùng làm bài đọc
              </button>
            )}
          </>
        }
      />
      <div className="rd-body">
        <section
          className="rd-block rd-block--main rd-block--read"
          aria-label={preview ? 'Bản xem trước' : 'Bài đọc hiện tại'}
        >
          <header className="rd-read__head">
            <b>{preview ? 'Bản xem trước' : 'Bài đọc'}</b>
            {preview && <span className="rd-wait">Chờ xác nhận</span>}
            <span className="acc-muted rd-num" data-testid="reading-preview-stats">
              {words} từ{per ? ` · ${scoreText(per)} từ mỗi câu` : ''}
            </span>
            <span className="aud-grow" />
            {preview && preview.reviewed !== preview.text && (
              <button
                type="button"
                className="ui-btn ui-btn--line"
                disabled={!idle || !ready || !used.length}
                data-testid="reading-recheck"
                onClick={recheck}
              >
                Soát lại
              </button>
            )}
            <div className="rd-switch" role="group" aria-label="Chế độ">
              <button
                type="button"
                aria-pressed={!preview || mode === 'mark'}
                data-testid="reading-mode-mark"
                onClick={() => setMode('mark')}
              >
                Xem đánh dấu
              </button>
              <button
                type="button"
                aria-pressed={!!preview && mode === 'edit'}
                data-testid="reading-mode-edit"
                // Bài đã dùng sửa chữ ở "2. Trình bày" (ô soạn có định dạng).
                onClick={() => (preview ? setMode('edit') : goText())}
              >
                Sửa chữ
              </button>
            </div>
          </header>
          {preview && mode === 'edit' ? (
            <div className="rd-read__edit">
              <textarea
                className="ui-input rd-original"
                aria-label="Chữ bản xem trước, sửa được"
                value={preview.text}
                data-testid="reading-preview-text"
                // Chữ ngoài bản nháp: Ctrl+Z do trình duyệt xử lý.
                data-own-undo
                onChange={(e) => setPreview({ ...preview, text: e.target.value })}
              />
              <p className="acc-muted">Dòng bắt đầu bằng # là tên bài, ## là tiêu đề nhỏ.</p>
            </div>
          ) : (
            <ReadingMarked
              blocks={blocks}
              focus={focused ? quotedKeys(blocks, focused) : new Set()}
              code={preview ? code : null}
              review={fresh}
              source={draft.source || (preview ? autoSource(used, true) : '')}
            />
          )}
        </section>
        <aside className="rd-block rd-block--side rd-block--tabs" aria-label="Tư liệu và đánh giá">
          <div className="rd-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'grade'}
              data-testid="reading-tab-grade"
              onClick={() => setTab('grade')}
            >
              Đánh giá{grade ? ` · ${totalText(grade.score)}` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'source'}
              data-testid="reading-tab-source"
              onClick={() => setTab('source')}
            >
              Tư liệu · {draft.materials.length}
            </button>
          </div>
          {running}
          {tab === 'grade' ? (
            <>
              <EvalPanel
                lib={lib}
                grade={grade}
                open={row}
                setOpen={setRow}
                warnings={
                  preview && code
                    ? {
                        count: warningCount(code, fresh, preview.missing),
                        body: (
                          <>
                            {!fresh && idle && (
                              <p className="acc-muted">
                                Bản này chưa được AI soát (hoặc đã sửa sau khi soát). Bấm "Soát
                                lại".
                              </p>
                            )}
                            <ReadingCheck
                              listOnly
                              code={code}
                              review={fresh}
                              missing={preview.missing}
                              names={used.map((m) => m.name)}
                            />
                          </>
                        ),
                      }
                    : undefined
                }
                run={
                  !grade || grade.oldText || grade.oldCriteria
                    ? {
                        label: grade ? 'Chấm lại' : 'Chấm bài',
                        disabled: !idle || !ready,
                        go: askGrade,
                      }
                    : undefined
                }
                rewrite={
                  asText(sources).length
                    ? { disabled: !idle || !ready || tooLong, go: rewrite }
                    : undefined
                }
              />
              {!preview && sourceField}
            </>
          ) : (
            <div className="rd-sources">
              {draft.materials.map((m, i) => {
                const on = shown?.id === m.id ? shown : null;
                return (
                  <div className="rd-sources__item" key={m.id} data-testid="reading-source-row">
                    <b>
                      {i + 1}. {m.name}
                    </b>
                    <p className="acc-row">
                      <span className="acc-muted">
                        {MATERIAL_NAME[m.type]} · {m.text.length} ký tự
                        {m.type === 'pdf' ? ' · AI chép, cần soát' : ''}
                      </span>
                      <span className="aud-grow" />
                      {([false, true] as const).map((edit) => (
                        <button
                          key={String(edit)}
                          type="button"
                          className="ui-btn rd-flat"
                          aria-expanded={on?.edit === edit}
                          onClick={() => setShown(on?.edit === edit ? null : { id: m.id, edit })}
                        >
                          {edit ? 'Sửa' : 'Xem'}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="ui-btn rd-flat rd-flat--danger"
                        disabled={!idle}
                        onClick={() =>
                          void ask(`Bỏ nguồn "${m.name}"?`, 'Chữ của nguồn này bị xóa.', 'Bỏ').then(
                            (ok) =>
                              ok &&
                              setDraft((d) => ({
                                ...d,
                                materials: d.materials.filter((x) => x.id !== m.id),
                              })),
                          )
                        }
                      >
                        Bỏ…
                      </button>
                    </p>
                    {on && (
                      <textarea
                        className="ui-input rd-original"
                        aria-label={`Chữ nguồn ${i + 1}`}
                        readOnly={!on.edit}
                        value={m.text}
                        onChange={(e) =>
                          setDraft((d) => ({
                            ...d,
                            materials: d.materials.map((x) =>
                              x.id === m.id ? { ...x, text: e.target.value, level: undefined } : x,
                            ),
                          }))
                        }
                      />
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                className="db-add"
                data-testid="reading-add-source"
                onClick={() => setRedo(true)}
              >
                + Thêm nguồn
              </button>
              {!preview && sourceField}
            </div>
          )}
        </aside>
      </div>
      {dialog && (
        <GradeDialog
          choices={choices}
          initial={plan}
          onClose={() => setDialog(false)}
          onRun={runGrade}
        />
      )}
      {compare && (
        <ReadingCompare
          old={compare.old}
          next={compare.next}
          busy={!idle}
          onKeep={() => setCompare(null)}
          onUse={() => void takeNew()}
        />
      )}
    </div>
  );
}

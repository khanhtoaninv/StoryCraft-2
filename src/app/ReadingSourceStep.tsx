// Bước 1 của Reading (SPEC §11.7): Tư liệu → Soạn bài đọc → Bản xem trước → Dùng làm bài đọc; Nguồn ghi cuối bài.
import { useEffect, useRef, useState } from 'react';
import {
  checkByCode,
  COMPOSE_LEVELS,
  DEFAULT_CRITERIA,
  FOCUS_MAX,
  warningCount,
  wordsShown,
  type ComposeLevel,
  type LevelRule,
  type Review,
  type SourceText,
} from '../core/readingCompose';
import {
  bodyText,
  countWords,
  hasBody,
  marksIn,
  MATERIAL_TOTAL,
  materialsLength,
  SOURCE_MAX,
  syncVocab,
  TEXT_MAX,
  textToBlocks,
  type Material,
} from '../core/readingKit';
import { autoSource } from '../core/readingSources';
import { newId } from '../core/ids';
import { toast } from '../ui/overlay';
import { takeSourceFocus } from './editEntry';
import { ask, Running } from './partsEdit';
import { ReadingCheck } from './ReadingCheck';
import { ReadingMaterials } from './ReadingMaterials';
import type { ReadingStep } from './readingDraft';

/** Bản soạn chờ xác nhận: chữ nhiều dòng, sửa được (không lưu). */
export interface Preview {
  level: ComposeLevel;
  genre: string;
  focus: string;
  /** Mã các nguồn đã dùng, theo số thứ tự khi soạn. */
  used: string[];
  text: string;
  missing: string[];
  review: Review | null;
  /** Chữ lúc soát: sửa khác đi thì kết quả soát cũ không dùng. */
  reviewed: string;
}

interface Choices {
  genres: { id: string; name: string }[];
  levels: LevelRule[];
}
const DEFAULTS: Choices = {
  genres: DEFAULT_CRITERIA.genres,
  levels: DEFAULT_CRITERIA.levels,
};

export function ReadingSourceStep(
  p: ReadingStep & { preview: Preview | null; setPreview: (v: Preview | null) => void },
) {
  const { lib, id, draft, setDraft, service, ready, preview, setPreview } = p;
  const { busy, call, cancel } = service;
  const idle = busy === null;
  const [level, setLevel] = useState<ComposeLevel>(preview?.level ?? 'A2');
  const [genre, setGenre] = useState(preview?.genre ?? 'info');
  const [focus, setFocus] = useState(preview?.focus ?? '');
  /** Nguồn bỏ chọn khi soạn (mặc định dùng tất cả). */
  const [off, setOff] = useState<string[]>([]);
  const [choices, setChoices] = useState<Choices>(DEFAULTS);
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
  const genreId = choices.genres.some((g) => g.id === genre)
    ? genre
    : (choices.genres[0]?.id ?? 'info');
  /** Độ dài đang áp cho cấp được chọn. */
  const levelRule = choices.levels.find((l) => l.level === level);
  const source = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (takeSourceFocus(id)) source.current?.focus();
  }, [id]);

  const filled = draft.materials.filter((m) => m.text.trim());
  const picked = filled.filter((m) => !off.includes(m.id));
  const tooLong = materialsLength(draft.materials) > MATERIAL_TOTAL;
  const asText = (list: Material[]): SourceText[] =>
    list.map((m) => ({ name: m.name, text: m.text }));

  /** Soạn (hoặc soát lại) rồi soát lần hai; lỗi khi soát thì bản soạn vẫn còn. */
  const check = (next: Preview, list: Material[], signal: AbortSignal) =>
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
  const compose = () => {
    const list = picked;
    const ask = { level, genre: genreId, focus: focus.trim() };
    call(
      'compose',
      async (signal) => {
        const out = await lib.readingCompose(id, { sources: asText(list), ...ask }, signal);
        const next: Preview = {
          ...ask,
          used: list.map((m) => m.id),
          text: out.text,
          missing: out.missing,
          review: null,
          reviewed: '',
        };
        if (!signal.aborted) setPreview(next);
        return check(next, list, signal);
      },
      setPreview,
    );
  };

  const usedBy = (v: Preview) =>
    v.used
      .map((mid) => draft.materials.find((m) => m.id === mid))
      .filter((m): m is Material => !!m);
  const used = preview ? usedBy(preview) : [];
  const rule = preview ? choices.levels[COMPOSE_LEVELS.indexOf(preview.level)] : null;
  const code = preview && rule ? checkByCode(preview.text, asText(used), rule) : null;
  const fresh = preview && preview.reviewed === preview.text ? preview.review : null;

  const recheck = () => {
    if (preview) call('compose', (signal) => check(preview, used, signal), setPreview);
  };

  /** Đặt bài đọc; đang có bài thì hỏi, nêu rõ phần bị ảnh hưởng. */
  const apply = async (
    text: string,
    bodyLevel: string | undefined,
    from: Material[],
    adapted: boolean,
  ) => {
    const blocks = textToBlocks(text);
    if (!blocks.length) return toast('Bài đang trống.', 'warn');
    if (bodyText(blocks).length > TEXT_MAX)
      return toast(`Bài đọc tối đa ${TEXT_MAX} ký tự.`, 'warn');
    if (hasBody(draft.blocks)) {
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
      blocks,
      images: [],
      bodyLevel,
      source: d.source.trim() ? d.source : autoSource(from, adapted).slice(0, SOURCE_MAX),
      vocab: syncVocab(blocks, [], () => newId('v')),
    }));
    setPreview(null);
    toast('Đã đặt bài đọc. Xem ở bước 3, rồi bấm "Lưu".');
  };
  const applyPreview = async () => {
    if (!preview || !code) return;
    const n = warningCount(code, fresh, preview.missing);
    const note = [
      n ? `Bản soạn còn ${n} cảnh báo.` : '',
      fresh ? '' : 'Bản này chưa được AI soát.',
    ].filter(Boolean);
    if (note.length && !(await ask('Dùng bản soạn này?', note.join(' '), 'Vẫn dùng'))) return;
    await apply(preview.text, preview.level, used, true);
  };

  const shownCurrent = !preview && hasBody(draft.blocks);
  return (
    <>
      <section className="rd-block rd-block--main" aria-label="Tư liệu">
        <ReadingMaterials
          {...p}
          off={off}
          setOff={setOff}
          onUse={(m) => void apply(m.text, m.level, [m], false)}
        />
      </section>
      {preview && code && rule && (
        <section className="rd-block rd-block--main" aria-label="Bản xem trước">
          <p className="acc-row">
            <b className="rd-title">Bản xem trước {preview.level}</b>
            <span className="rd-wait">Chờ xác nhận</span>
            <span className="aud-grow" />
            <span className="acc-muted" data-testid="reading-preview-stats">
              {code.words} / {wordsShown(rule)} từ · trung bình {code.per} từ mỗi câu
            </span>
          </p>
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
          <p className="acc-row">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={!idle || !ready || !used.length || preview.reviewed === preview.text}
              data-testid="reading-recheck"
              onClick={recheck}
            >
              Soát lại
            </button>
            <button
              type="button"
              className="ui-btn ui-btn--primary"
              disabled={!idle}
              data-testid="reading-use-preview"
              onClick={() => void applyPreview()}
            >
              Dùng làm bài đọc
            </button>
          </p>
          {!fresh && idle && (
            <p className="acc-muted">
              Bản này chưa được AI soát (hoặc đã sửa sau khi soát). Bấm "Soát lại".
            </p>
          )}
          <ReadingCheck
            code={code}
            review={fresh}
            missing={preview.missing}
            names={used.map((m) => m.name)}
          />
        </section>
      )}
      {shownCurrent && (
        <section className="rd-block rd-block--main" aria-label="Bài đọc hiện tại">
          <p className="acc-row">
            <b className="rd-title">Bài đọc hiện tại</b>
            <span className="acc-muted">{countWords(bodyText(draft.blocks))} từ</span>
          </p>
          <div className="rd-current" data-testid="reading-current">
            {draft.blocks.map((b, i) => (
              <p key={i} data-h={b.h}>
                {b.runs.map((r) => r.t).join('')}
              </p>
            ))}
          </div>
          <p className="acc-muted">Sửa chữ và trình bày ở bước 3.</p>
        </section>
      )}
      <aside className="rd-block rd-block--side" aria-label="Soạn bài đọc">
        <b className="rd-title">Soạn bài đọc</b>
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
        <button
          type="button"
          className={preview ? 'ui-btn ui-btn--line rd-run' : 'ui-btn ui-btn--primary rd-run'}
          disabled={!idle || !ready || !picked.length || tooLong}
          data-testid="reading-compose"
          onClick={compose}
        >
          {preview ? 'Soạn lại' : 'Soạn bài đọc'}
        </button>
        {busy === 'compose' && (
          <p className="acc-row">
            <Running tid="reading" text="Đang soạn và soát…" onCancel={cancel} />
          </p>
        )}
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
      </aside>
    </>
  );
}

// Quiz Card và Quiz đối tượng (SPEC §5, CARD-QUIZ-CHI-TIET §3–4).
// Khi dạy: tương tác, trạng thái nằm ở bộ máy chạy bài (`ctx.quizRuns`, `ctx.onQuiz`).
// Khi soạn / ảnh thu nhỏ: vẽ tĩnh câu đang chọn, đánh dấu đáp án đúng cho người soạn.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { plainText } from '../rich';
import { LectureIcon } from '../icons';
import { colorOf, unit } from '../theme';
import { RichText } from '../RichText';
import './card.css';
import './quiz.css';
import {
  hideOrder,
  Ico,
  liveScale,
  CardSound,
  Pic,
  srcOf,
  Txt,
  useFit,
  useOptAuto,
  useRootRef,
  type CardEnv,
  type Crop,
  useBox2,
} from './kit';
import { DEFAULT_SCALE, lookVars, sizedScale } from './model';
import {
  blankChoices,
  blankParts,
  blanksOf,
  correctResp,
  isAnswered,
  isExam,
  parseTemplate,
  optColsOf,
  optLayoutOf,
  quizDataOf,
  quizPages,
  sortItems,
  startQuiz,
  tfList,
  tfValues,
  tokensOf,
  triesLimit,
  wordBank,
  type QOption,
  type QState,
  type Question,
  type QuizAction,
  type QuizData,
  type QuizPages,
  type QuizRun,
} from './quiz';
import { QUIZ_PARTS, quizPartOn, variantOf, type QuizVariant } from './quizModel';

const AUTO_KINDS = new Set([
  'one',
  'tf',
  'dnd-pairs',
  'dnd-topbottom',
  'dnd-sort',
  'dnd-words',
  'link',
]);
const LETTERS = 'ABCDEFGHIJKL';

interface BodyProps {
  env: CardEnv;
  quiz: QuizData;
  q: Question;
  /** Chỉ số câu trong `questions` (đường dẫn sửa tại chỗ). */
  qi: number;
  s: QState;
  live: boolean;
  /** Quiz Card (sửa chữ tại chỗ được) hay Quiz đối tượng. */
  card: boolean;
  variant: QuizVariant;
  set: (resp: string[]) => void;
  submit: () => void;
  /**
   * Được hiện đáp án đúng chưa. Bài kiểm tra: chỉ khi đã xong cả bài (Xem lại) hoặc bấm bóng đèn;
   * trước đó chỉ đánh dấu câu trả lời của học sinh (không lộ đáp án đúng). Mặc định: có.
   */
  reveal?: boolean;
}

/** Dấu đúng / sai của một lựa chọn sau khi chấm. Chưa được hiện đáp án: chỉ đánh dấu cái đã chọn. */
function doneMark(s: QState, reveal: boolean, right: boolean, sel: boolean) {
  if (reveal) return right ? 'ok' : sel ? 'no' : undefined;
  return sel ? (s.ok ? 'ok' : 'no') : undefined;
}
/** Dấu của thẻ đã đặt (kéo thả): chưa được hiện đáp án thì chỉ đánh dấu khi đúng cả câu. */
const placedMark = (s: QState, reveal: boolean, placed: boolean) =>
  s.done && placed && (reveal || s.ok) ? 'ok' : undefined;

/** Nút khi dạy, khối thường khi soạn (để bấm chọn và sửa chữ tại chỗ không bị nút nuốt). */
function Btn({
  live,
  children,
  onClick,
  disabled,
  ...rest
}: {
  live: boolean;
  children?: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
} & Record<string, unknown>) {
  if (!live) return <div {...rest}>{children}</div>;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Ô đích kéo thả: chứa được thẻ (nút) bên trong nên không dùng thẻ button. */
function Slot({
  live,
  disabled,
  children,
  onClick,
  ...rest
}: {
  live: boolean;
  disabled?: boolean;
  children?: ReactNode;
  onClick?: () => void;
} & Record<string, unknown>) {
  if (!live || disabled) return <div {...rest}>{children}</div>;
  return (
    <div
      role="button"
      tabIndex={0}
      {...rest}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        e.stopPropagation();
        onClick?.();
      }}
    >
      {children}
    </div>
  );
}

/** Mũi tên chuyển tiêu điểm giữa các nút của một nhóm (không để trình dạy chuyển slide). */
function arrowNav(e: KeyboardEvent<HTMLElement>) {
  if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].includes(e.key)) return;
  const list = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')];
  const at = list.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  e.stopPropagation();
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
  list[(at + step + list.length) % list.length]?.focus();
}
/** Phím trong vùng quiz không lọt ra trình dạy (Space / mũi tên là chuyển slide). */
const keepKeys = (e: KeyboardEvent) => {
  if ([' ', 'ArrowRight', 'ArrowLeft', 'PageDown', 'PageUp'].includes(e.key)) e.stopPropagation();
};

// ---------- Chọn đáp án ----------

/** Hình của đáp án: ảnh > icon > emoji > ô trống (ưu tiên icon khi kiểu nội dung là icon). */
function OptPic({ env, o, iconFirst }: { env: CardEnv; o: QOption; iconFirst?: boolean }) {
  const icon = o.icon ? (
    <span className="lq-opt__icon">
      <LectureIcon name={o.icon} />
    </span>
  ) : null;
  if (iconFirst && icon) return icon;
  if (o.img)
    return <Pic env={env} src={o.img} className="lq-opt__img" crop={o.crop} zoom="answer" />;
  if (icon) return icon;
  if (o.emoji) return <span className="lq-opt__emoji">{o.emoji}</span>;
  // Ô trống: hình đại diện, chờ tải ảnh / chọn icon.
  return (
    <span className="lq-opt__icon lq-opt__ph" data-empty="1">
      <LectureIcon name="picture" />
    </span>
  );
}

function Choice({ env, quiz, q, qi, s, live, card, variant, set, reveal = true }: BodyProps) {
  const multi = q.kind === 'many';
  const all = q.options ?? [];
  const ids = s.order.length === all.length ? s.order : all.map((o) => o.id);
  // Quiz đối tượng có `optContent` (đợt dùng thử C3): đáp án vẽ theo media + Text.
  if (!card && quiz.optContent)
    return <MediaChoice env={env} quiz={quiz} q={q} s={s} live={live} set={set} reveal={reveal} />;
  // Kiểu nội dung do người soạn chọn (optView); chưa chọn thì theo mẫu.
  const content = quiz.optView?.content;
  // Bố cục đáp án: Dọc = 1 cột, Ngang = số cột (mặc định bằng số đáp án), Mẫu = theo mẫu.
  const colsSet = optColsOf(quiz.optView, all.length);
  const view = content
    ? content === 'text' || content === 'iconText'
      ? 'list'
      : 'image'
    : (variant.opts ?? 'list');
  const showText =
    !content || content === 'text' || content === 'imgText' || content === 'iconText';
  const cols = colsSet ?? (content && view === 'image' ? 2 : undefined);
  return (
    <div
      className="lq-opts"
      role={multi ? 'group' : 'radiogroup'}
      aria-label="Đáp án"
      data-view={view}
      data-content={content}
      data-opt-layout={optLayoutOf(quiz.optView)}
      data-cols={cols && (cols > 1 || colsSet) ? cols : undefined}
      style={
        cols && (cols > 1 || colsSet)
          ? ({ ['--lq-cols' as string]: cols } as CSSProperties)
          : undefined
      }
      data-part="opts"
      onKeyDown={arrowNav}
    >
      {ids.map((id, n) => {
        const j = all.findIndex((o) => o.id === id);
        const o = all[j];
        if (!o) return null;
        const sel = s.resp.includes(id);
        const right = (q.answer ?? []).includes(id);
        const mark = s.done
          ? doneMark(s, reveal, right, sel)
          : s.last === 'no' && sel
            ? 'no'
            : undefined;
        return (
          <Btn
            key={id}
            live={live}
            className="lq-opt"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={sel}
            data-opt={id}
            data-sel={sel ? '1' : undefined}
            data-mark={mark}
            data-answer={!env.ctx.play && right ? '1' : undefined}
            data-tone={view === 'tiles' ? n % 4 : undefined}
            aria-label={showText ? undefined : plainText(o.text ?? '') || `Đáp án ${n + 1}`}
            disabled={s.done}
            onClick={() =>
              set(multi ? (sel ? s.resp.filter((x) => x !== id) : [...s.resp, id]) : [id])
            }
          >
            {view === 'list' && content !== 'iconText' && (
              <span className="lq-opt__key">{LETTERS[n] ?? n + 1}</span>
            )}
            {content === 'iconText' && <OptPic env={env} o={o} iconFirst />}
            {view === 'image' && <OptPic env={env} o={o} iconFirst={content === 'icon'} />}
            {!content && view !== 'image' && o.emoji && <span>{o.emoji}</span>}
            {!showText ? null : card ? (
              <Txt
                env={env}
                path={`questions.${qi}.options.${j}.text`}
                tag="span"
                value={o.text ?? ''}
              />
            ) : (
              <span>{o.text ?? ''}</span>
            )}
          </Btn>
        );
      })}
    </div>
  );
}

/** Video của một đáp án: khung 4:3; bấm nút Play để xem / dừng, bấm chỗ khác trong ô để chọn đáp án. */
function OptVideo({ env, src, live }: { env: CardEnv; src: string | null; live: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [on, setOn] = useState(false);
  const url = srcOf(env.ctx.course, src);
  return (
    <span className="lq-opt__media lq-opt__video" data-empty={url ? undefined : '1'}>
      {url && (
        <video
          ref={ref}
          src={live ? url : `${url}#t=0.1`}
          muted={!live}
          playsInline
          preload="metadata"
          onPlay={(e) => {
            setOn(true);
            env.ctx.onMedia?.(env.obj.id, 'play', e.currentTarget);
          }}
          onPause={() => setOn(false)}
          onEnded={(e) => {
            setOn(false);
            env.ctx.onMedia?.(env.obj.id, 'end', e.currentTarget);
          }}
        />
      )}
      <span
        className="lq-opt__play"
        role={live && url ? 'button' : undefined}
        tabIndex={live && url ? 0 : undefined}
        aria-label={on ? 'Dừng video' : 'Phát video'}
        data-on={on ? '1' : undefined}
        onClick={
          live && url
            ? (e) => {
                e.stopPropagation();
                const v = ref.current;
                if (!v) return;
                if (v.paused) void v.play();
                else v.pause();
              }
            : undefined
        }
        onKeyDown={
          live && url
            ? (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                e.stopPropagation();
                const v = ref.current;
                if (!v) return;
                if (v.paused) void v.play();
                else v.pause();
              }
            : undefined
        }
      >
        <Ico name={on ? 'pause' : 'play'} />
      </span>
    </span>
  );
}

/**
 * Đáp án của Quiz đối tượng theo `optContent` (đợt dùng thử C3-05, C3-06):
 * - Ảnh / Video: khung 4:3; không chữ thì chỉ có khung ảnh; có chữ thì ảnh trên, chữ dưới trong một
 *   khung đáp án (ảnh sát lề trên, trái, phải của khung).
 * - Audio: nút cỡ M; không chữ thì chỉ có nút; có chữ thì nút trên, chữ dưới trong một khung.
 * - Chỉ chữ: như ô đáp án thường.
 * Ô đáp án là `div` (không phải `button`) vì bên trong có nút Play / nút nghe.
 */
function MediaChoice({
  env,
  quiz,
  q,
  s,
  live,
  set,
  reveal = true,
}: Pick<BodyProps, 'env' | 'quiz' | 'q' | 's' | 'live' | 'set' | 'reveal'>) {
  const multi = q.kind === 'many';
  const all = q.options ?? [];
  const ids = s.order.length === all.length ? s.order : all.map((o) => o.id);
  const { media, text } = quiz.optContent!;
  const colsSet = optColsOf(quiz.optView, all.length);
  const cols = colsSet ?? (media === 'none' ? undefined : Math.max(1, all.length));
  return (
    <div
      className="lq-opts"
      role={multi ? 'group' : 'radiogroup'}
      aria-label="Đáp án"
      data-view="media"
      data-media={media}
      data-text={text ? '1' : undefined}
      data-opt-layout={optLayoutOf(quiz.optView)}
      data-cols={cols ? cols : undefined}
      style={cols ? ({ ['--lq-cols' as string]: cols } as CSSProperties) : undefined}
      data-part="opts"
      onKeyDown={arrowNav}
    >
      {ids.map((id, n) => {
        const o = all.find((x) => x.id === id);
        if (!o) return null;
        const sel = s.resp.includes(id);
        const right = (q.answer ?? []).includes(id);
        const mark = s.done
          ? doneMark(s, reveal, right, sel)
          : s.last === 'no' && sel
            ? 'no'
            : undefined;
        const pick = () =>
          set(multi ? (sel ? s.resp.filter((x) => x !== id) : [...s.resp, id]) : [id]);
        const can = live && !s.done;
        return (
          <div
            key={id}
            className="lq-opt lq-opt--m"
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={sel}
            aria-disabled={s.done || undefined}
            aria-label={text ? undefined : plainText(o.text ?? '') || `Đáp án ${n + 1}`}
            tabIndex={can ? 0 : undefined}
            data-opt={id}
            data-sel={sel ? '1' : undefined}
            data-mark={mark}
            data-answer={!env.ctx.play && right ? '1' : undefined}
            data-bare={media !== 'none' && !text ? '1' : undefined}
            onClick={
              can
                ? (e) => {
                    e.stopPropagation();
                    pick();
                  }
                : undefined
            }
            onKeyDown={
              can
                ? (e) => {
                    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' '))
                      return;
                    e.preventDefault();
                    e.stopPropagation();
                    pick();
                  }
                : undefined
            }
          >
            {media === 'img' && (
              <Pic env={env} src={o.img} className="lq-opt__media" zoom="answer" />
            )}
            {media === 'video' && <OptVideo env={env} src={o.video ?? null} live={live} />}
            {media === 'audio' && (
              <CardSound
                env={env}
                soundKey={`opt:${id}`}
                audio={o.audio}
                say={o.text ?? ''}
                label={`Nghe đáp án ${n + 1}`}
                className="lq-opt__snd"
              />
            )}
            {text && <span className="lq-opt__text">{o.text ?? ''}</span>}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Đúng / Sai ----------

function TrueFalse({ env, quiz, q, qi, s, live, card, variant, set, reveal = true }: BodyProps) {
  const rows = tfList(q) ? q.options! : [null];
  const right = correctResp(q);
  // Bản 10: nhãn riêng của câu (2 hoặc 3 ô); trống thì theo chữ chung của quiz.
  const defaults = [quiz.text?.t ?? 'True', quiz.text?.f ?? 'False', 'Not Given'];
  const labels: [string, string][] = tfValues(q).map((v, i) => [
    v,
    q.labels?.[i]?.trim() || defaults[i],
  ]);
  return (
    <div className="lq-tf" data-view={variant.tf ?? 'list'} data-part="opts">
      {rows.map((o, i) => (
        <div
          key={o?.id ?? i}
          className="lq-tf__row"
          role="radiogroup"
          aria-label={plainText(o?.text ?? q.prompt)}
          onKeyDown={arrowNav}
        >
          {o &&
            (card ? (
              <Txt
                env={env}
                path={`questions.${qi}.options.${i}.text`}
                className="lq-tf__text"
                value={o.text ?? ''}
              />
            ) : (
              <div className="lq-tf__text">{o.text ?? ''}</div>
            ))}
          <div className="lq-tf__btns">
            {labels.map(([v, label]) => {
              const sel = s.resp[i] === v;
              const mark = s.done
                ? doneMark(s, reveal, right[i] === v, sel)
                : s.last === 'no' && sel
                  ? 'no'
                  : undefined;
              return (
                <Btn
                  key={v}
                  live={live}
                  className="lq-opt lq-tf__btn"
                  role="radio"
                  aria-checked={sel}
                  data-tf={v}
                  data-sel={sel ? '1' : undefined}
                  data-mark={mark}
                  data-answer={!env.ctx.play && right[i] === v ? '1' : undefined}
                  disabled={s.done}
                  onClick={() => {
                    const next = Array.from({ length: rows.length }, (_, k) => s.resp[k] ?? '');
                    next[i] = v;
                    set(next);
                  }}
                >
                  {label}
                </Btn>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Gạch chân ----------

function Underline({ env, q, s, live, set, reveal = true }: BodyProps) {
  const tokens = tokensOf(q);
  return (
    <div
      className="lq-words"
      data-part="opts"
      role="group"
      aria-label="Các từ của câu"
      onKeyDown={arrowNav}
    >
      {tokens.map((t, i) => {
        const id = String(i);
        const sel = s.resp.includes(id);
        const mark = s.done ? doneMark(s, reveal, !!t.key, sel) : undefined;
        return (
          <Btn
            key={i}
            live={live}
            className="lq-word"
            role="checkbox"
            aria-checked={sel}
            data-word={i}
            data-sel={sel ? '1' : undefined}
            data-mark={mark}
            data-answer={!env.ctx.play && t.key ? '1' : undefined}
            disabled={s.done}
            onClick={() => set(sel ? s.resp.filter((x) => x !== id) : [...s.resp, id])}
          >
            {t.text}
          </Btn>
        );
      })}
    </div>
  );
}

// ---------- Viết, điền chỗ trống ----------

/** Độ rộng mặc định của ô gõ (ký tự). */
const BLANK_CH = 8;

function Field({
  live,
  value,
  answer,
  s,
  reveal,
  view,
  label,
  autoFocus,
  onChange,
  onEnter,
}: {
  live: boolean;
  value: string;
  answer: string;
  s: QState;
  reveal: boolean;
  view: string;
  label: string;
  autoFocus?: boolean;
  onChange: (v: string) => void;
  onEnter: () => void;
}) {
  const shown = s.done && !s.ok && reveal ? answer : value;
  // Ô rộng bằng nhau lúc đầu (không lộ độ dài đáp án), giãn theo chữ gõ (D5-06, D7-15).
  const width = `${Math.max(BLANK_CH, shown.length + 2)}ch`;
  const mark = s.done ? (reveal || s.ok ? 'ok' : 'no') : s.last === 'no' ? 'no' : undefined;
  if (!live)
    return (
      <span className="lq-input" data-view={view} style={{ width }}>
        {' '}
      </span>
    );
  return (
    <input
      className="lq-input"
      data-view={view}
      data-mark={mark}
      style={{ width }}
      aria-label={label}
      ref={autoFocus ? (el) => el?.focus() : undefined}
      value={shown}
      disabled={s.done}
      autoCapitalize="off"
      autoComplete="off"
      spellCheck={false}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') onEnter();
      }}
    />
  );
}

function Write({ q, s, live, variant, set, submit, reveal = true }: BodyProps) {
  return (
    <div className="lq-write" data-view={variant.input ?? 'box'} data-part="opts">
      <Field
        live={live}
        value={s.resp[0] ?? ''}
        answer={(q.accept ?? [])[0] ?? ''}
        s={s}
        reveal={reveal}
        view={variant.input ?? 'box'}
        label="Câu trả lời"
        onChange={(v) => set([v])}
        onEnter={submit}
      />
    </div>
  );
}

function Cloze({ q, s, live, variant, set, submit, reveal = true }: BodyProps) {
  const segs = parseTemplate(q.template);
  const bank = wordBank(q);
  let b = -1;
  const setAt = (at: number, v: string) => {
    const next = Array.from({ length: bank.length }, (_, k) => s.resp[k] ?? '');
    next[at] = v;
    set(next);
  };
  return (
    <div className="lq-cloze" data-part="opts">
      {segs.map((seg, i) => {
        if (!seg.key) return <span key={i}>{seg.text}</span>;
        const at = ++b;
        if (q.blankKind === 'choose')
          return (
            <Choose
              key={i}
              live={live}
              value={s.resp[at] ?? ''}
              answer={bank[at] ?? ''}
              choices={blankChoices(q, seg.text)}
              s={s}
              reveal={reveal}
              label={`Chỗ trống ${at + 1}`}
              onChange={(v) => setAt(at, v)}
            />
          );
        if (q.blankKind === 'fix')
          return (
            <Fix
              key={i}
              live={live}
              wrong={blankParts(q, seg.text).others[0] ?? ''}
              s={s}
              value={s.resp[at] ?? ''}
              answer={bank[at] ?? ''}
              reveal={reveal}
              label={`Chỗ sai ${at + 1}`}
              onChange={(v) => setAt(at, v)}
              onEnter={submit}
            />
          );
        return (
          <Field
            key={i}
            live={live}
            value={s.resp[at] ?? ''}
            answer={bank[at] ?? ''}
            s={s}
            reveal={reveal}
            view={variant.input === 'line' ? 'line' : 'box'}
            label={`Chỗ trống ${at + 1}`}
            onChange={(v) => setAt(at, v)}
            onEnter={submit}
          />
        );
      })}
    </div>
  );
}

/** Chỗ trống "chọn trong câu" (bản 10): một ô chọn giữa đáp án và các từ khác. */
function Choose({
  live,
  value,
  answer,
  choices,
  s,
  reveal,
  label,
  onChange,
}: {
  live: boolean;
  value: string;
  answer: string;
  choices: string[];
  s: QState;
  reveal: boolean;
  label: string;
  onChange: (v: string) => void;
}) {
  if (!live) return <span className="lq-choose">({choices.join(' / ')})</span>;
  const shown = s.done && !s.ok && reveal ? answer : value;
  const mark = s.done ? (reveal || s.ok ? 'ok' : 'no') : s.last === 'no' ? 'no' : undefined;
  return (
    <select
      className="lq-input lq-choose"
      data-mark={mark}
      aria-label={label}
      value={shown}
      disabled={s.done}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <option value="">…</option>
      {choices.map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </select>
  );
}

/** Chỗ "bấm từ sai rồi gõ lại" (bản 10): hiện từ sai; bấm thì thành ô gõ chữ sửa. */
function Fix({
  live,
  wrong,
  value,
  answer,
  s,
  reveal,
  label,
  onChange,
  onEnter,
}: {
  live: boolean;
  wrong: string;
  value: string;
  answer: string;
  s: QState;
  reveal: boolean;
  label: string;
  onChange: (v: string) => void;
  onEnter: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (!live || (!open && !value && !s.done))
    return (
      <button
        type="button"
        className="lq-fix"
        aria-label={`${label}: ${wrong}. Bấm để sửa`}
        disabled={!live}
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
      >
        {wrong}
      </button>
    );
  return (
    <Field
      live={live}
      value={value}
      answer={answer}
      s={s}
      reveal={reveal}
      view="box"
      label={label}
      autoFocus={open && !value}
      onChange={onChange}
      onEnter={onEnter}
    />
  );
}

// ---------- Kéo thả: bấm thẻ rồi bấm ô đích, hoặc kéo thẻ vào ô đích ----------

interface Ghost {
  x: number;
  y: number;
  text: string;
}
function usePlace(live: boolean, onPlace: (src: string, dst: string) => void) {
  const [held, setHeld] = useState<string | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const place = useRef(onPlace);
  useLayoutEffect(() => {
    place.current = onPlace;
  });
  /** Thuộc tính của thẻ kéo. `tap` = việc làm khi chỉ bấm (mặc định: cầm / bỏ thẻ). */
  const src = (id: string, text: string, tap?: () => void) =>
    !live
      ? { 'data-src': id }
      : {
          'data-src': id,
          'data-held': held === id ? '1' : undefined,
          'aria-pressed': held === id,
          onClick: () => (tap ? tap() : setHeld((h) => (h === id ? null : id))),
          onPointerDown: (e: PointerEvent<HTMLElement>) => {
            if (e.button !== 0) return;
            const root = e.currentTarget.closest<HTMLElement>('.lc');
            if (!root) return;
            const sx = e.clientX;
            const sy = e.clientY;
            let moved = false;
            const local = (ev: globalThis.PointerEvent) => {
              const r = root.getBoundingClientRect();
              const k = r.width / root.offsetWidth || 1;
              return { x: (ev.clientX - r.left) / k, y: (ev.clientY - r.top) / k, text };
            };
            const move = (ev: globalThis.PointerEvent) => {
              if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
              moved = true;
              setGhost(local(ev));
            };
            const up = (ev: globalThis.PointerEvent) => {
              window.removeEventListener('pointermove', move);
              window.removeEventListener('pointerup', up);
              window.removeEventListener('pointercancel', up);
              setGhost(null);
              if (!moved) return;
              const zone = document
                .elementFromPoint(ev.clientX, ev.clientY)
                ?.closest<HTMLElement>('[data-drop]');
              if (zone && root.contains(zone)) place.current(id, zone.dataset.drop!);
              setHeld(null);
            };
            window.addEventListener('pointermove', move);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
          },
        };
  /** Thuộc tính của ô đích. */
  const dst = (id: string) =>
    !live
      ? { 'data-drop': id }
      : {
          'data-drop': id,
          'data-ready': held ? '1' : undefined,
          onClick: () => {
            if (!held) return;
            place.current(held, id);
            setHeld(null);
          },
        };
  const ghostEl = ghost && (
    <div className="lq-chip lq-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">
      {plainText(ghost.text)}
    </div>
  );
  return { held, src, dst, ghostEl };
}

/** Câu trả lời đang hiện: hết lượt mà sai thì hiện đáp án đúng. */
const shownResp = (q: Question, s: QState, reveal = true) =>
  s.done && !s.ok && reveal ? correctResp(q) : s.resp;
const fill = (resp: string[], n: number) => Array.from({ length: n }, (_, k) => resp[k] ?? '');

function Pairs({ env, q, qi, s, live, card, variant, set, reveal = true }: BodyProps) {
  const pairs = q.pairs ?? [];
  const resp = fill(shownResp(q, s, reveal), pairs.length);
  const order = s.order.length === pairs.length ? s.order : pairs.map((_, i) => String(i));
  const put = (item: string, target: string) => {
    const next = fill(s.resp, pairs.length).map((t) => (t === target ? '' : t));
    next[Number(item)] = target;
    set(next);
  };
  const { src, dst, ghostEl } = usePlace(live && !s.done, put);
  const free = pairs.map((_, i) => i).filter((i) => resp[i] === '');
  // Mỗi bên của cặp là chữ hay ảnh (bốn kiểu: chữ–chữ, ảnh–ảnh, chữ–ảnh, ảnh–chữ).
  const itemPic = q.pairView?.item === 'img' && !variant.label;
  const targetPic = q.pairView?.target === 'img' && !variant.label;
  const chip = (i: number, placed: boolean) => (
    <Btn
      key={`c${i}`}
      live={live}
      className="lq-chip"
      data-pic={itemPic ? '1' : undefined}
      aria-label={itemPic ? plainText(pairs[i].item) || `Thẻ ${i + 1}` : undefined}
      disabled={s.done}
      data-mark={placedMark(s, reveal, placed)}
      {...src(
        String(i),
        pairs[i].item,
        placed
          ? () => {
              const next = fill(s.resp, pairs.length);
              next[i] = '';
              set(next);
            }
          : undefined,
      )}
    >
      {itemPic ? (
        <Pic env={env} src={pairs[i].itemImg} className="lq-chip__img" zoom="answer" />
      ) : card && !placed ? (
        <Txt env={env} path={`questions.${qi}.pairs.${i}.item`} tag="span" value={pairs[i].item} />
      ) : (
        <RichText content={pairs[i].item} theme={env.ctx.course.theme} />
      )}
    </Btn>
  );
  const zone = (t: string) => {
    const ti = Number(t);
    const item = resp.findIndex((x) => x === t);
    const style: CSSProperties | undefined = variant.label
      ? { left: `${pairs[ti].x ?? 50}%`, top: `${pairs[ti].y ?? 50}%` }
      : undefined;
    // Ô đích là ảnh: khung thả bao quanh ảnh, thẻ thả vào nằm trong khung (một khối).
    if (targetPic)
      return (
        <div key={t} className="lq-zone" style={style} data-zone={t} data-pic="1">
          <Slot
            live={live}
            className="lq-slot lq-slot--pic"
            aria-label={`Ô đích: ${plainText(pairs[ti].target) || `Ảnh ${ti + 1}`}`}
            disabled={s.done}
            {...dst(t)}
          >
            <Pic env={env} src={pairs[ti].targetImg} className="lq-zone__img" zoom="answer" />
            <div className="lq-slot__drop">{item >= 0 ? chip(item, true) : null}</div>
          </Slot>
        </div>
      );
    return (
      <div key={t} className="lq-zone" style={style} data-zone={t}>
        <Slot
          live={live}
          className="lq-slot"
          aria-label={`Ô đích: ${plainText(pairs[ti].target)}`}
          disabled={s.done}
          {...dst(t)}
        >
          {item >= 0 ? chip(item, true) : null}
        </Slot>
        {card ? (
          <Txt
            env={env}
            path={`questions.${qi}.pairs.${ti}.target`}
            className="lq-zone__label"
            value={pairs[ti].target}
          />
        ) : (
          <div className="lq-zone__label">
            <RichText content={pairs[ti].target} theme={env.ctx.course.theme} />
          </div>
        )}
      </div>
    );
  };
  const view = variant.label ? 'label' : q.kind === 'dnd-topbottom' ? 'topbottom' : 'pairs';
  return (
    <div className="lq-dnd" data-view={view} data-part="opts">
      <div className="lq-bank">{free.map((i) => chip(i, false))}</div>
      {variant.label ? (
        <Pic env={env} src={q.media?.img} className="lq-labelpic">
          {order.map(zone)}
        </Pic>
      ) : (
        <div className="lq-zones">{order.map(zone)}</div>
      )}
      {ghostEl}
    </div>
  );
}

function Sort({ q, s, live, set, reveal = true }: BodyProps) {
  const items = sortItems(q);
  const groups = q.groups ?? [];
  const resp = fill(shownResp(q, s, reveal), items.length);
  const order = s.order.length === items.length ? s.order.map(Number) : items.map((_, i) => i);
  const put = (item: string, group: string) => {
    const next = fill(s.resp, items.length);
    next[Number(item)] = group;
    set(next);
  };
  const { src, dst, ghostEl } = usePlace(live && !s.done, put);
  const chip = (i: number, placed: boolean) => (
    <Btn
      key={i}
      live={live}
      className="lq-chip"
      disabled={s.done}
      data-mark={placedMark(s, reveal, placed)}
      {...src(
        String(i),
        items[i].text,
        placed
          ? () => {
              const next = fill(s.resp, items.length);
              next[i] = '';
              set(next);
            }
          : undefined,
      )}
    >
      {items[i].text}
    </Btn>
  );
  return (
    <div className="lq-dnd" data-view="sort" data-part="opts">
      <div className="lq-bank">
        {order.filter((i) => resp[i] === '').map((i) => chip(i, false))}
      </div>
      <div className="lq-groups">
        {groups.map((g, gi) => (
          <Slot
            key={gi}
            live={live}
            className="lq-group"
            aria-label={`Nhóm ${g.name}`}
            disabled={s.done}
            {...dst(String(gi))}
          >
            <div className="lq-group__name">{g.name}</div>
            <div className="lq-group__items">
              {order.filter((i) => resp[i] === String(gi)).map((i) => chip(i, true))}
            </div>
          </Slot>
        ))}
      </div>
      {ghostEl}
    </div>
  );
}

function Words({ q, s, live, set, reveal = true }: BodyProps) {
  const segs = parseTemplate(q.template);
  const bank = wordBank(q);
  const n = blanksOf(q).length;
  const resp = fill(shownResp(q, s, reveal), n);
  const order = s.order.length === n ? s.order.map(Number) : bank.map((_, i) => i);
  // Thẻ trong kho đã dùng: mỗi lần một từ nằm trong câu thì một thẻ cùng chữ rời kho.
  const used = new Set<number>();
  for (const w of resp) {
    if (!w) continue;
    const k = order.find((i) => !used.has(i) && bank[i] === w);
    if (k !== undefined) used.add(k);
  }
  const put = (srcId: string, blank: string) => {
    const next = fill(s.resp, n);
    // Nguồn là thẻ trong kho ("b3") hoặc từ đang nằm ở chỗ trống khác ("s1").
    const word = srcId.startsWith('s')
      ? next[Number(srcId.slice(1))]
      : bank[Number(srcId.slice(1))];
    if (srcId.startsWith('s')) next[Number(srcId.slice(1))] = '';
    next[Number(blank)] = word;
    set(next);
  };
  const { src, dst, ghostEl } = usePlace(live && !s.done, put);
  let b = -1;
  return (
    <div className="lq-dnd" data-view="words" data-part="opts">
      <div className="lq-bank">
        {order
          .filter((i) => !used.has(i))
          .map((i) => (
            <Btn
              key={i}
              live={live}
              className="lq-chip"
              disabled={s.done}
              {...src(`b${i}`, bank[i])}
            >
              {bank[i]}
            </Btn>
          ))}
      </div>
      <div className="lq-cloze">
        {segs.map((seg, i) => {
          if (!seg.key) return <span key={i}>{seg.text}</span>;
          const at = ++b;
          const w = resp[at];
          return (
            <Slot
              key={i}
              live={live}
              className="lq-slot lq-slot--inline"
              aria-label={`Chỗ trống ${at + 1}`}
              disabled={s.done}
              {...dst(String(at))}
            >
              {w ? (
                <Btn
                  live={live}
                  className="lq-chip"
                  disabled={s.done}
                  data-mark={placedMark(s, reveal, true)}
                  {...src(`s${at}`, w, () => {
                    const next = fill(s.resp, n);
                    next[at] = '';
                    set(next);
                  })}
                >
                  {w}
                </Btn>
              ) : null}
            </Slot>
          );
        })}
      </div>
      {ghostEl}
    </div>
  );
}

// ---------- Nối dây ----------

function Link({ env, q, qi, s, live, card, set, reveal = true }: BodyProps) {
  const pairs = q.pairs ?? [];
  const resp = fill(shownResp(q, s, reveal), pairs.length);
  const order = s.order.length === pairs.length ? s.order : pairs.map((_, i) => String(i));
  const put = (item: string, target: string) => {
    const next = fill(s.resp, pairs.length).map((t) => (t === target ? '' : t));
    next[Number(item)] = target;
    set(next);
  };
  const { src, dst, ghostEl } = usePlace(live && !s.done, put);
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [size, setSize] = useState('');
  const key = resp.join(',');
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const k = r.width / el.offsetWidth || 1;
    const at = (sel: string) => {
      const d = el.querySelector<HTMLElement>(sel)?.getBoundingClientRect();
      return d
        ? { x: (d.left + d.width / 2 - r.left) / k, y: (d.top + d.height / 2 - r.top) / k }
        : null;
    };
    const next: string[] = [];
    key.split(',').forEach((t, i) => {
      if (!t) return;
      const a = at(`[data-dot="l${i}"]`);
      const b = at(`[data-dot="r${t}"]`);
      if (!a || !b) return;
      const mx = (a.x + b.x) / 2;
      next.push(`M${a.x} ${a.y} C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`);
    });
    setLines((cur) => (cur.join('|') === next.join('|') ? cur : next));
  }, [key, size]);
  // Card đổi cỡ thì các chấm đổi chỗ: đo lại.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setSize(`${el.offsetWidth}x${el.offsetHeight}`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="lq-link" data-part="opts" ref={box}>
      <svg className="lq-link__lines" aria-hidden="true" data-done={s.done ? '1' : undefined}>
        {lines.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
      <div className="lq-link__col">
        {pairs.map((p, i) => (
          <Btn
            key={i}
            live={live}
            className="lq-link__item"
            disabled={s.done}
            data-linked={resp[i] !== '' ? '1' : undefined}
            {...src(
              String(i),
              p.item,
              resp[i] !== ''
                ? () => {
                    const next = fill(s.resp, pairs.length);
                    next[i] = '';
                    set(next);
                  }
                : undefined,
            )}
          >
            {card ? (
              <Txt env={env} path={`questions.${qi}.pairs.${i}.item`} tag="span" value={p.item} />
            ) : (
              <RichText content={p.item} theme={env.ctx.course.theme} />
            )}
            <i className="lq-dot" data-dot={`l${i}`} />
          </Btn>
        ))}
      </div>
      <div className="lq-link__col">
        {order.map((t) => (
          <Btn
            key={t}
            live={live}
            className="lq-link__item lq-link__item--r"
            disabled={s.done}
            {...dst(t)}
          >
            <i className="lq-dot" data-dot={`r${t}`} />
            {card ? (
              <Txt
                env={env}
                path={`questions.${qi}.pairs.${t}.target`}
                tag="span"
                value={pairs[Number(t)].target}
              />
            ) : (
              <RichText content={pairs[Number(t)].target} theme={env.ctx.course.theme} />
            )}
          </Btn>
        ))}
      </div>
      {ghostEl}
    </div>
  );
}

function Body(p: BodyProps) {
  switch (p.q.kind) {
    case 'one':
    case 'many':
      return <Choice {...p} />;
    case 'tf':
      return <TrueFalse {...p} />;
    case 'underline':
      return <Underline {...p} />;
    case 'write':
      return <Write {...p} />;
    case 'cloze':
      return <Cloze {...p} />;
    case 'dnd-sort':
      return <Sort {...p} />;
    case 'dnd-words':
      return <Words {...p} />;
    case 'link':
      return <Link {...p} />;
    default:
      return <Pairs {...p} />;
  }
}

// ---------- Khung chung ----------

const FIXED_RAND = () => 0.999999;

function useQuiz(env: CardEnv) {
  const { obj, ctx } = env;
  const quiz = useMemo(() => quizDataOf(obj)!, [obj]);
  const liveRun = ctx.quizRuns?.[obj.id];
  const live = env.live && !!liveRun && !!ctx.onQuiz;
  // Khi soạn: trạng thái tĩnh, thứ tự đúng như soạn.
  const still = useMemo(() => startQuiz(quiz, FIXED_RAND), [quiz]);
  const n = quiz.questions.length;
  // "Hiện đáp án" của Task: mọi câu hiện như đã chấm kèm đáp án đúng (chỉ đổi cách hiện, bài làm
  // thật không đổi nên tắt lệnh thì trở lại như cũ). Bài kiểm tra không áp (SPEC §6.9).
  const shownAll = live && !!ctx.quizReveal?.[obj.id] && !isExam(quiz);
  const revealed = useMemo(
    () =>
      shownAll && liveRun
        ? {
            ...liveRun,
            qs: Object.fromEntries(
              Object.entries(liveRun.qs).map(([id, s]) => [id, s.done ? s : { ...s, done: true }]),
            ),
          }
        : null,
    [shownAll, liveRun],
  );
  const run: QuizRun = live
    ? (revealed ?? liveRun)
    : { ...still, at: Math.min(n - 1, Math.max(0, ctx.shown?.[obj.id] ?? 0)) };
  const act = (a: QuizAction) => ctx.onQuiz?.(obj.id, a);
  /** Đặt câu trả lời; kiểu tự chấm (không cần nút Submit) thì chấm ngay khi trả lời đủ. */
  const setter = (q: Question, auto: boolean) => (resp: string[]) => {
    act({ t: 'set', q: q.id, resp });
    if (auto && AUTO_KINDS.has(q.kind) && isAnswered(q, resp)) act({ t: 'submit', q: q.id });
  };
  /** `reveal` = được hiện đáp án đúng (bài kiểm tra: sau Xem lại hoặc bóng đèn). */
  const fbText = (kind: QState['last'], reveal = true): string => {
    const tok = (ctx.course.theme.tokens.quiz ?? {}) as Record<string, unknown>;
    if (kind === 'ok') return String(tok.okText ?? 'Great!');
    if (kind === 'no') return String(tok.noText ?? 'Try again!');
    // Bài kiểm tra: sai là hết lượt ngay, nên luôn có chữ báo sai.
    // Chưa được hiện đáp án thì không dùng chữ "đáp án đúng được đánh dấu".
    if (kind === 'fail' && !reveal) return String(tok.wrongText ?? 'Incorrect');
    if (kind === 'fail')
      return String(tok.failText || (isExam(quiz) ? (tok.wrongText ?? 'Incorrect') : ''));
    return '';
  };
  return { quiz, run, live, act, setter, fbText };
}

/**
 * Nội dung chung của Quiz Card (SPEC §5.1, bản 1.4): video (có thì thay ảnh), ảnh, nút nghe (Audio
 * theo khối) và chữ, đặt trên các câu. Chưa có gì thì khi soạn hiện ô mờ để bấm chọn phần.
 */
function Shared({
  env,
  shared,
  showImg = true,
  showAud = true,
}: {
  env: CardEnv;
  shared: QuizData['shared'];
  /** Đồng bộ 10, C2: bật / tắt riêng Khung Hình và Nút Audio của Nội dung chung. */
  showImg?: boolean;
  showAud?: boolean;
}) {
  const { obj, ctx } = env;
  const raw = shared ?? {};
  const sh = {
    ...raw,
    ...(showImg ? {} : { img: undefined, video: undefined }),
    ...(showAud ? {} : { audio: undefined }),
  };
  const videoSrc = srcOf(ctx.course, sh.video);
  const empty = !sh.text && !sh.img && !sh.audio && !videoSrc;
  // Khi soạn (đợt dùng thử C2-01): phần bật thì mặc định có một khung hình; có chữ hoặc âm thì hiện thêm
  // chữ và nút âm riêng. Khi dạy: chưa có nội dung chung nào thì không hiện gì.
  const frame = !!env.sample && showImg;
  if (empty && !frame) return null;
  return (
    <div className="lq-shared" data-part="shared" data-testid="quiz-shared">
      {videoSrc ? (
        env.live ? (
          <video
            className="lq-shared__media"
            data-testid="quiz-shared-video"
            src={videoSrc}
            controls
            playsInline
            onClick={(e) => e.stopPropagation()}
            onPlay={(e) => ctx.onMedia?.(obj.id, 'play', e.currentTarget)}
            onEnded={(e) => ctx.onMedia?.(obj.id, 'end', e.currentTarget)}
          />
        ) : (
          <video
            className="lq-shared__media"
            data-testid="quiz-shared-video"
            src={`${videoSrc}#t=0.1`}
            muted
            preload="metadata"
            aria-hidden="true"
          />
        )
      ) : (
        (!!sh.img || frame) && (
          <Pic
            env={env}
            src={sh.img}
            className="lq-shared__media lq-shared__img"
            zoom="img"
            crop={sh.crop}
            // Độ rộng < 100 %: thu hẹp bề ngang. Chiều cao đặt theo tỉ lệ với bề rộng (`imgH`, kéo mép
            // dưới ảnh); chưa đặt thì giữ như cũ (cao hơn thì card tràn và tự ẩn phần).
            style={
              sh.imgPct || sh.imgH
                ? {
                    ...(sh.imgPct ? { width: `${sh.imgPct}%`, alignSelf: 'center' } : {}),
                    ...(sh.imgH
                      ? { aspectRatio: `100 / ${sh.imgH}`, height: 'auto', flex: 'none' }
                      : {}),
                  }
                : undefined
            }
          />
        )
      )}
      {(!!sh.audio || !!sh.text) && (
        <div className="lc-row lq-shared__row">
          {!!sh.audio && (
            <CardSound
              env={env}
              soundKey="shared"
              audio={sh.audio}
              say={sh.text ?? ''}
              label="Nghe nội dung chung"
            />
          )}
          <Txt env={env} path="shared.text" className="lq-shared__text" value={sh.text ?? ''} />
        </div>
      )}
    </div>
  );
}

export function QuizView({ env, stagger }: { env: CardEnv; stagger?: boolean }) {
  const { ctx } = env;
  const { quiz, run, live, act, setter, fbText } = useQuiz(env);
  const ref = useRootRef();
  // Đợt 21: Cỡ chữ riêng (Theo slide / A1–A4) thì kéo góc chỉ đổi khung, chữ giữ nguyên.
  const fixed = sizedScale(quiz, ctx.course.theme);
  const scale =
    (fixed ?? liveScale(env, quiz.scale ?? DEFAULT_SCALE)) *
    (quiz.scroll ? (ctx.textZoom ?? 1) : 1);
  const { vars, fontPx, small } = lookVars(
    ctx.course.theme,
    ctx.course.frame,
    scale,
    quiz.look,
    'quiz',
    ctx.density,
  );
  const on = (k: string) => quizPartOn(quiz, k);
  const { hidden, over } = useFit(
    ref,
    quiz.scroll ? [] : hideOrder(QUIZ_PARTS, on),
    `${JSON.stringify(quiz)}|${run.at}|${ctx.density ?? 1}`,
  );
  useBox2(ref, ctx.course, fixed !== null ? fontPx * 1.25 : undefined, quiz.scroll);
  const show = (k: string) => on(k) && !hidden.includes(k);
  const look = (quiz.look ?? {}) as Record<string, unknown>;
  const optAuto = useOptAuto(ref, `${JSON.stringify(quiz)}|${run.at}|${hidden.join()}`, {
    border: look.optBorder !== undefined,
    radius: look.optRadius !== undefined,
  });
  const variant = variantOf(quiz);
  const n = quiz.questions.length;
  // Trang câu hỏi (0.10.12): vắng mặt thì theo mẫu ("Nhiều câu cùng lúc" = cùng một trang).
  const pageMode: QuizPages = quiz.pages ?? (variant.all ? 'all' : 'one');
  // Tự ngắt khi đầy: số câu mỗi trang đo khi vẽ (bớt dần tới khi khung chứa vừa).
  const [per, setPer] = useState<{ key: string; n: number }>({ key: '', n: Infinity });
  const fitKey = `${JSON.stringify(quiz)}|${pageMode}`;
  const perNow = per.key === fitKey ? per.n : Infinity;
  const pages = quizPages(quiz, pageMode, perNow);
  const at = Math.min(run.at, n - 1);
  const pageIdx = Math.max(
    0,
    pages.findIndex((p) => p.includes(at)),
  );
  const page = pages[pageIdx] ?? [at];
  const all = page.length > 1;
  const cur = quiz.questions[at];
  const s = run.qs[cur.id];
  const hasCheck = on('check');
  const limit = triesLimit(quiz);
  const exam = isExam(quiz);
  // Khung ảnh câu hỏi (% chiều cao; bố cục ngang: % chiều rộng). Chưa đặt: theo mẫu (tối đa 38 %).
  const rawPct = (quiz.look as { mediaPct?: unknown } | undefined)?.mediaPct;
  const mediaPct =
    typeof rawPct === 'number' ? Math.min(80, Math.max(20, Math.round(rawPct))) : null;
  // Bài kiểm tra: làm xong thì mở bảng điểm; "Xem lại" quay về các câu (đã khóa, có đánh dấu đúng / sai).
  const [sum, setSum] = useState(false);
  const showSum = live && exam && run.complete && sum;
  // Bài kiểm tra: đáp án đúng chỉ hiện khi đã xong bài và bấm Xem lại (hoặc câu đã bấm bóng đèn).
  const [seen, setSeen] = useState(false);
  const [peeked, setPeeked] = useState<string[]>([]);
  const reviewed = seen && run.complete;
  const reveal = (q: Question) => !live || !exam || reviewed || peeked.includes(q.id);
  // Bài làm được đặt lại (Làm lại, vào lại slide): bỏ trạng thái đã xem đáp án.
  const anyDone = Object.values(run.qs).some((x) => x.done);
  const [wasDone, setWasDone] = useState(anyDone);
  if (wasDone !== anyDone) {
    setWasDone(anyDone);
    if (!anyDone) {
      setSeen(false);
      setPeeked([]);
    }
  }
  const text = quiz.text ?? {};
  const list = page.map((i) => ({ q: quiz.questions[i], i }));
  const pageIds = list.map(({ q }) => q.id);
  const needSubmit = (q: Question) => hasCheck || !AUTO_KINDS.has(q.kind);
  const pending = list.filter(({ q }) => !run.qs[q.id].done);
  const canSubmit = pending.some(({ q }) => needSubmit(q) && isAnswered(q, run.qs[q.id].resp));
  const showSubmit = pending.some(({ q }) => needSubmit(q));
  const pageDone = list.every(({ q }) => run.qs[q.id].done);
  const last = all
    ? pageDone
      ? null
      : (list.map(({ q }) => run.qs[q.id].last).find((x) => x === 'no') ?? null)
    : s.last;
  const done = all ? pageDone : s.done;
  const firstOf = (k: number) => pages[k]?.[0] ?? 0;
  const mainRef = useRef<HTMLDivElement>(null);
  // Tự ngắt khi đầy: trang tràn thì bớt một câu mỗi trang (đo lại sau mọi lần vẽ), tối thiểu một câu.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    if (pageMode !== 'auto') return;
    const el = mainRef.current;
    if (!el) return;
    const over = el.scrollHeight > el.clientHeight + 2;
    if (over && page.length > 1) setPer({ key: fitKey, n: page.length - 1 });
  });
  const mode = quiz.feedback?.mode ?? 'bar';

  /** Quiz trong khung tương tác (SPEC §11.7): số câu dạng Q1, Q2…; "Làm lại" nằm ở menu khung. */
  const inFrame = !!env.obj.config?.inFrame;
  // Chuyển sang câu khác thì tắt Evidence (mỗi lúc chỉ một câu được tô).
  const proofOn = ((env.obj.config?.proofOn as string[] | undefined) ?? []).length > 0;
  const lastAt = useRef(at);
  useEffect(() => {
    if (lastAt.current === at) return;
    lastAt.current = at;
    if (inFrame && proofOn) ctx.frameRun?.('see:');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  const block = ({ q, i }: { q: Question; i: number }) => {
    const qs = run.qs[q.id];
    return (
      <div
        key={q.id}
        className="lq-q"
        data-q={q.id}
        data-kind={q.kind}
        data-done={qs.done ? (qs.ok ? 'ok' : 'fail') : undefined}
      >
        {show('img') && !variant.label && (!!q.media?.img || !!env.sample) && (
          <Pic
            env={env}
            src={q.media?.img}
            part="img"
            className="lq-media"
            zoom="img"
            crop={(q.media as { crop?: Crop } | undefined)?.crop}
          />
        )}
        {(show('q') || show('aud')) && (
          <div className="lc-row lq-prompt">
            {inFrame && (
              <span className="lq-qtag" data-testid="quiz-qtag">
                Q{(env.obj.config?.qno as number | undefined) ?? i + 1}
              </span>
            )}
            {show('aud') && (
              <CardSound
                env={env}
                part="aud"
                soundKey={`q:${q.id}`}
                audio={q.media?.audio}
                say={q.prompt}
                label="Nghe câu hỏi"
              />
            )}
            {show('q') && (
              <Txt
                env={env}
                path={`questions.${i}.prompt`}
                part="q"
                className="lq-prompt__text"
                value={q.prompt}
              />
            )}
          </div>
        )}
        {show('guide') && (!all || i === page[0]) && (
          <Txt
            env={env}
            path="text.guide"
            part="guide"
            className="lc-meta"
            value={text.guide ?? ''}
          />
        )}
        <Body
          env={env}
          quiz={quiz}
          q={q}
          qi={i}
          s={qs}
          live={live}
          card
          variant={variant}
          set={setter(q, !hasCheck)}
          submit={() => act(all ? { t: 'submit', ids: pageIds } : { t: 'submit', q: q.id })}
          reveal={reveal(q)}
        />
        {inFrame && (env.obj.config?.seeIn as string[] | undefined)?.includes(q.id) && (
          <button
            type="button"
            className="lt-btn lq-see"
            data-testid="quiz-see"
            aria-pressed={!!(env.obj.config?.proofOn as string[] | undefined)?.includes(q.id)}
            onClick={(e) => {
              e.stopPropagation();
              ctx.frameRun?.(`see:${q.id}`);
            }}
          >
            Evidence
          </button>
        )}
        {show('hint') && !!q.hint && (qs.hint || !ctx.play) && (
          <Txt
            env={env}
            path={`questions.${i}.hint`}
            part="hint"
            className="lq-hint"
            value={q.hint}
          />
        )}
        {show('expl') && !!q.why && ((qs.done && reveal(q)) || !ctx.play) && (
          <Txt env={env} path={`questions.${i}.why`} part="expl" className="lq-why" value={q.why} />
        )}
      </div>
    );
  };

  return (
    <div
      ref={ref}
      className="lc lq"
      data-quiz={quiz.form}
      data-preset={quiz.preset}
      data-layout={quiz.layout === 'row' ? 'row' : 'column'}
      data-all={all ? '1' : undefined}
      data-scroll={quiz.scroll ? '1' : undefined}
      data-over={!ctx.play && over ? '1' : undefined}
      data-hid={hidden.length ? hidden.join(' ') : undefined}
      data-small-card={!ctx.play && small ? '1' : undefined}
      data-stagger={stagger ? '1' : undefined}
      data-complete={run.complete ? (run.passed ? 'pass' : 'fail') : undefined}
      data-media-h={mediaPct !== null ? '1' : undefined}
      style={{
        ...(vars as CSSProperties),
        ...optAuto,
        fontSize: fontPx,
        ['--lq-media-h' as string]: mediaPct !== null ? `${mediaPct}%` : undefined,
      }}
      onKeyDown={live ? keepKeys : undefined}
    >
      {(show('chip') || show('num') || show('score') || live) && (
        <div className="lq-head">
          {show('chip') && (
            <Txt
              env={env}
              path="text.chip"
              part="chip"
              className="lc-chip"
              value={text.chip ?? ''}
            />
          )}
          {show('num') && (
            <span className="lq-num" data-part="num">
              {text.num ?? 'Câu'}{' '}
              {all
                ? pages.length > 1
                  ? `${page[0] + 1}–${page[page.length - 1] + 1}`
                  : n
                : at + 1}
              /{n}
            </span>
          )}
          <span className="lq-grow" />
          {show('score') && (
            <span className="lq-score" data-part="score" data-testid="quiz-score">
              {text.score ?? 'Điểm'} {run.score}/{run.max}
              {limit > 0 && !all && !exam
                ? ` · ${text.tries ?? 'Lượt'} ${Math.min(s.tries + (s.done ? 0 : 1), limit)}/${limit}`
                : ''}
            </span>
          )}
          {live && !inFrame && (
            <button
              type="button"
              className="lq-icon"
              aria-label="Làm lại"
              title="Làm lại"
              onClick={(e) => {
                e.stopPropagation();
                setSum(false);
                setSeen(false);
                setPeeked([]);
                act({ t: 'reset' });
              }}
            >
              ↺
            </button>
          )}
        </div>
      )}
      {show('prog') && (
        <div
          className="lc-prog"
          data-part="prog"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={n}
          aria-valuenow={quiz.questions.filter((q) => run.qs[q.id].done).length}
        >
          <i
            style={{
              width: `${(quiz.questions.filter((q) => run.qs[q.id].done).length / n) * 100}%`,
            }}
          />
        </div>
      )}
      {show('shared') && !showSum && (
        <Shared
          env={env}
          shared={quiz.shared}
          showImg={quiz.parts?.sharedImg !== false}
          showAud={quiz.parts?.sharedAud !== false}
        />
      )}
      {showSum ? (
        <div className="lq-main lq-sum" data-testid="quiz-summary">
          <div className="lq-sum__score">
            {text.score ?? 'Điểm'} {run.score}/{run.max}
          </div>
          <div className="lq-sum__pass" data-pass={run.passed ? '1' : '0'}>
            {run.passed ? (text.pass ?? 'Đạt') : (text.failed ?? 'Chưa đạt')}
          </div>
          <ol className="lq-sum__list">
            {quiz.questions.map((q, i) => (
              <li key={q.id} data-ok={run.qs[q.id].ok ? '1' : '0'}>
                <button
                  type="button"
                  className="lq-sum__item"
                  title="Xem lại câu này"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSum(false);
                    setSeen(true);
                    act({ t: 'go', at: i });
                  }}
                >
                  <span className="lq-sum__mark" aria-hidden="true">
                    <Ico name={run.qs[q.id].ok ? 'check' : 'cross'} />
                  </span>
                  <span className="lq-sum__q">
                    {i + 1}. {plainText(q.prompt)}
                  </span>
                  <span className="lq-sum__pts">
                    {run.qs[q.id].score}/{typeof q.points === 'number' ? q.points : 1}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <div className="lq-main" data-fit ref={mainRef} data-pages={pageMode}>
          {list.map(block)}
        </div>
      )}
      <div className="lq-foot">
        <div
          className="lq-fb"
          role="status"
          aria-live="polite"
          data-kind={last ?? undefined}
          data-mode={mode}
          data-testid="quiz-feedback"
        >
          {showSum
            ? ''
            : fbText(
                last,
                list.every(({ q }) => reveal(q)),
              )}
          {run.complete && n > 1 && !showSum && (
            <span data-testid="quiz-result">
              {' '}
              {text.score ?? 'Điểm'} {run.score}/{run.max} ·{' '}
              {run.passed ? (text.pass ?? 'Đạt') : (text.failed ?? 'Chưa đạt')}
            </span>
          )}
        </div>
        {show('hint') && !!cur.hint && !all && !s.done && !s.hint && (
          <Btn
            live={live}
            className="lq-btn lq-btn--line"
            data-part="hint"
            onClick={() => act({ t: 'hint', q: cur.id })}
          >
            {text.hintLabel ?? 'Gợi ý'}
          </Btn>
        )}
        {live &&
          exam &&
          !!quiz.peek &&
          !showSum &&
          list.some(({ q }) => run.qs[q.id].done && !reveal(q)) && (
            <button
              type="button"
              className="lq-btn lq-btn--line lq-peek"
              data-testid="quiz-peek"
              aria-label="Xem đáp án câu này"
              title="Xem đáp án câu này"
              onClick={(e) => {
                e.stopPropagation();
                setPeeked((p) => [...p, ...list.map(({ q }) => q.id)]);
              }}
            >
              <Ico name="bulb" />
            </button>
          )}
        {showSubmit && (
          <Btn
            live={live}
            className="lq-btn"
            data-part="check"
            data-testid="quiz-submit"
            disabled={!canSubmit}
            onClick={() => act(all ? { t: 'submit', ids: pageIds } : { t: 'submit', q: cur.id })}
          >
            {text.check ?? 'Submit'}
          </Btn>
        )}
        {inFrame &&
          !!env.obj.config?.nav &&
          (['prev', 'next'] as const).map((dir) => {
            // Mỗi câu một icon (khung Ảnh): ‹ › mở thẻ của câu kề trong cùng ảnh.
            const to = (env.obj.config!.nav as { prev?: string; next?: string })[dir];
            return (
              <button
                key={dir}
                type="button"
                className="lq-btn lq-btn--line"
                data-testid={`quiz-pin-${dir}`}
                aria-label={dir === 'prev' ? 'Câu trước' : 'Câu sau'}
                disabled={!to}
                onClick={(e) => {
                  e.stopPropagation();
                  if (to) ctx.frameRun?.(`open:${to}`);
                }}
              >
                {dir === 'prev' ? '‹' : '›'}
              </button>
            );
          })}
        {live && exam && run.complete && !showSum && pageIdx > 0 && (
          <button
            type="button"
            className="lq-btn lq-btn--line"
            data-testid="quiz-prev"
            aria-label="Câu trước"
            onClick={(e) => {
              e.stopPropagation();
              act({ t: 'go', at: firstOf(pageIdx - 1) });
            }}
          >
            ‹
          </button>
        )}
        {live && quiz.nav && !exam && pages.length > 1 && !showSum && (
          <>
            {(['prev', 'next'] as const).map((dir) => {
              const to = pageIdx + (dir === 'prev' ? -1 : 1);
              return (
                <button
                  key={dir}
                  type="button"
                  className="lq-btn lq-btn--line"
                  data-testid={`quiz-${dir}`}
                  aria-label={dir === 'prev' ? 'Câu trước' : 'Câu sau'}
                  disabled={to < 0 || to >= pages.length}
                  onClick={(e) => {
                    e.stopPropagation();
                    act({ t: 'go', at: firstOf(to) });
                  }}
                >
                  {dir === 'prev' ? '‹' : '›'}
                </button>
              );
            })}
          </>
        )}
        {live && done && pageIdx < pages.length - 1 && !showSum && !(quiz.nav && !exam) && (
          <button
            type="button"
            className="lq-btn"
            data-testid="quiz-next"
            onClick={(e) => {
              e.stopPropagation();
              act({ t: 'go', at: firstOf(pageIdx + 1) });
            }}
          >
            {text.next ?? 'Tiếp'} ›
          </button>
        )}
        {live && exam && run.complete && !showSum && pageIdx === pages.length - 1 && (
          <button
            type="button"
            className="lq-btn"
            data-testid="quiz-to-summary"
            onClick={(e) => {
              e.stopPropagation();
              setSum(true);
            }}
          >
            {text.result ?? 'Kết quả'} ›
          </button>
        )}
        {showSum && (
          <>
            <button
              type="button"
              className="lq-btn lq-btn--line"
              data-testid="quiz-review"
              onClick={(e) => {
                e.stopPropagation();
                setSum(false);
                setSeen(true);
                act({ t: 'go', at: 0 });
              }}
            >
              {text.review ?? 'Xem lại'}
            </button>
            <button
              type="button"
              className="lq-btn"
              data-testid="quiz-retry"
              onClick={(e) => {
                e.stopPropagation();
                setSum(false);
                setSeen(false);
                setPeeked([]);
                act({ t: 'reset' });
              }}
            >
              {text.retry ?? 'Làm lại'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/** Quiz đối tượng (SPEC §5.2): không có khung card, chỉ vùng trả lời và dòng phản hồi. */
export function QuizObjView({ env }: { env: CardEnv }) {
  const { obj, ctx } = env;
  const { quiz, run, live, act, setter, fbText } = useQuiz(env);
  const objRef = useRootRef();
  const c = obj.config ?? {};
  const scale = typeof c.scale === 'number' ? c.scale : DEFAULT_SCALE;
  const { vars, fontPx, small } = lookVars(
    ctx.course.theme,
    ctx.course.frame,
    scale,
    undefined,
    'quiz',
    ctx.density,
  );
  const q = quiz.questions[0];
  const s = run.qs[q.id];
  const zone = obj.type === 'hotspotQuiz';
  const cols = typeof c.cols === 'number' && c.cols > 0 ? c.cols : null;
  // Bố trí bên trong khối (Panel › Quiz › Bố trí): khoảng cách (đơn vị logic), căn, vị trí và
  // phần trăm vùng câu hỏi (trên: % chiều cao; trái: % chiều rộng).
  const u = unit(ctx.course.frame);
  // Khoảng cách mặc định của mọi loại Quiz đối tượng là 20 (đợt dùng thử C3-01).
  const gap = typeof c.gap === 'number' && c.gap >= 0 ? c.gap : 20;
  // Câu hỏi: Audio (nếu có) trước, rồi Text (C3-04). Kiểu khối đáp án: nền, có viền, có bo (C3-07).
  const qc = quiz.qContent ?? { text: true, audio: false };
  const os = quiz.optStyle;
  const theme = ctx.course.theme;
  const showPrompt = (qc.text && !!q.prompt) || qc.audio;
  const align = c.align === 'center' || c.align === 'end' ? c.align : undefined;
  const qpos = c.qPos === 'left' ? 'left' : undefined;
  const qPct = typeof c.qPct === 'number' ? Math.min(70, Math.max(10, Math.round(c.qPct))) : null;
  const limit = triesLimit(quiz);
  const optAuto = useOptAuto(objRef, `${JSON.stringify(quiz)}|${obj.w}x${obj.h}`, {
    border: os?.border === false,
    radius: os?.radius === false,
  });
  return (
    <div
      ref={objRef}
      className="lc lq lq--obj"
      data-quiz-obj={obj.type}
      data-small-card={!ctx.play && small ? '1' : undefined}
      data-complete={run.complete ? (run.passed ? 'pass' : 'fail') : undefined}
      data-align={align}
      data-qpos={qpos && showPrompt ? qpos : undefined}
      data-qpct={qPct !== null && showPrompt ? '1' : undefined}
      style={{
        ...(vars as CSSProperties),
        ...optAuto,
        fontSize: fontPx,
        ['--lq-cols' as string]: cols ?? undefined,
        ['--lc-gap' as string]: `${gap * u}px`,
        ...(os?.fill !== undefined
          ? {
              ['--lq-fill' as string]:
                os.fill === 'none' ? 'transparent' : colorOf(theme, os.fill, 'card'),
            }
          : {}),
        ...(os?.border === false ? { ['--lq-border' as string]: '0px' } : {}),
        ...(os?.radius === false ? { ['--lq-radius' as string]: '0px' } : {}),
        ['--lq-q' as string]: qPct !== null ? `${qPct}%` : undefined,
      }}
      onKeyDown={live ? keepKeys : undefined}
    >
      {showPrompt && (
        <div className="lq-prompt__text" data-part="q">
          {qc.audio && (
            <CardSound
              env={env}
              soundKey="prompt"
              audio={q.media?.audio}
              say={q.prompt}
              label="Nghe câu hỏi"
              className="lq-prompt__snd"
            />
          )}
          {qc.text && !!q.prompt && <span>{q.prompt}</span>}
        </div>
      )}
      {!zone && (
        <div className="lq-main">
          <div className="lq-q" data-kind={q.kind}>
            <Body
              env={env}
              quiz={quiz}
              q={q}
              qi={0}
              s={s}
              live={live}
              card={false}
              variant={{ opts: 'tiles', input: 'box' }}
              set={setter(q, true)}
              submit={() => act({ t: 'submit', q: q.id })}
            />
          </div>
        </div>
      )}
      <div className="lq-foot">
        <div
          className="lq-fb"
          role="status"
          aria-live="polite"
          data-kind={s.last ?? undefined}
          data-mode="text"
          data-testid="quiz-feedback"
        >
          {fbText(s.last)}
        </div>
        {limit > 0 && !s.done && (
          <span className="lq-score">
            {s.tries}/{limit}
          </span>
        )}
        {!AUTO_KINDS.has(q.kind) && !s.done && (
          <Btn
            live={live}
            className="lq-btn"
            data-testid="quiz-submit"
            disabled={!isAnswered(q, s.resp)}
            onClick={() => act({ t: 'submit', q: q.id })}
          >
            Submit
          </Btn>
        )}
        {live && s.done && (
          <button
            type="button"
            className="lq-icon"
            aria-label="Làm lại"
            onClick={(e) => {
              e.stopPropagation();
              act({ t: 'reset' });
            }}
          >
            ↺
          </button>
        )}
      </div>
    </div>
  );
}

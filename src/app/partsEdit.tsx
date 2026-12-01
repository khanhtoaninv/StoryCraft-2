// Phần soạn dùng chung của màn sửa Audio và Video (SPEC §11.7, §12.4): gọi dịch vụ (hỏi trước, hủy được), tạo
// script (tự động / dán chữ), các dòng script (Enter ngắt, Backspace gộp), tùy chọn tạo quiz và một câu hỏi.
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import {
  LEVEL_NAME,
  OPTION_COUNT,
  questionError,
  SUGGEST_COUNTS,
  TYPE_NAME,
  type AudioQuestion,
  type QuestionType,
  type SuggestLevel,
} from '../core/audioKit';
import { newId } from '../core/ids';
import type { ScriptLine } from '../core/types';
import { plainText } from '../lecture/rich';
import { confirmDialog } from '../ui/overlay';
import { IconButton } from '../ui/IconButton';
import { Badge } from './OpsKit';
import { guard } from './resourceActions';

export const clock = (t: number) =>
  `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

/** Hỏi trước một thao tác mất dữ liệu (§8.8). */
export const ask = async (title: string, body: string, confirmLabel = 'Xóa') =>
  (await confirmDialog({ title, body, confirmLabel, danger: true })).ok;

/** Xác nhận gửi nội dung ra dịch vụ ngoài: hỏi lần đầu của mỗi tài khoản trên máy này. */
async function consent(user: string) {
  const key = `sc.audio.consent.${user}`;
  try {
    if (localStorage.getItem(key)) return true;
  } catch {
    /* không đọc được thì hỏi */
  }
  const r = await confirmDialog({
    title: 'Gửi nội dung ra dịch vụ ngoài?',
    body: 'Tệp âm (với video: phần tiếng tách từ video), script, tư liệu, trang PDF hoặc chữ của bài đọc được gửi tới dịch vụ trí tuệ nhân tạo bên ngoài (OpenAI) để tạo script, âm, ảnh, nội dung, bài đọc và câu hỏi. Không gửi nội dung có thông tin riêng của học sinh.',
    confirmLabel: 'Đồng ý gửi',
  });
  if (!r.ok) return false;
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* lần sau hỏi lại */
  }
  return true;
}

/** Lệnh gọi dịch vụ đang chạy; "Hủy" làm kết quả về sau bị bỏ. */
export function useService<K extends string>(user: string) {
  const [busy, setBusy] = useState<K | null>(null);
  const running = useRef<AbortController | null>(null);
  useEffect(() => () => running.current?.abort(), []);
  const call = <T,>(kind: K, run: (signal: AbortSignal) => Promise<T>, done: (v: T) => void) =>
    void guard(async () => {
      if (!(await consent(user))) return;
      const ctl = new AbortController();
      running.current = ctl;
      setBusy(kind);
      try {
        const v = await run(ctl.signal);
        if (!ctl.signal.aborted) done(v);
      } catch (e) {
        if (!ctl.signal.aborted) throw e;
      } finally {
        if (running.current === ctl) {
          running.current = null;
          setBusy(null);
        }
      }
    });
  const cancel = () => {
    running.current?.abort();
    running.current = null;
    setBusy(null);
  };
  return { busy, setBusy, call, cancel };
}

export function Running({
  text,
  tid,
  onCancel,
}: {
  text: string;
  tid: string;
  onCancel: () => void;
}) {
  return (
    <>
      <span role="status">{text}</span>
      <button
        type="button"
        className="ui-btn ui-btn--line"
        data-testid={`${tid}-cancel`}
        onClick={onCancel}
      >
        Hủy
      </button>
    </>
  );
}

/** Hai cách tạo script: tự động, hoặc dán chữ rồi canh thời gian. */
export function ScriptMaker({
  tid,
  names = ['Tạo script tự động', 'Dán chữ có sẵn'],
  disabled,
  paste,
  setPaste,
  onMake,
  running,
  pasteLabel = 'Chữ của bài nghe (mỗi dòng một dòng script)',
  onRemove,
}: {
  pasteLabel?: string;
  /** Đã có script: nút "tạo tự động" thành nút xoá. */
  onRemove?: { label: string; disabled: boolean; run: () => void };
  tid: string;
  /** Chữ trên hai nút. */
  names?: [string, string];
  disabled: boolean;
  /** null = chưa mở ô dán. */
  paste: string | null;
  setPaste: (v: string | null) => void;
  onMake: (mode: 'auto' | 'paste') => void;
  running: ReactNode;
}) {
  return (
    <>
      <p className="acc-row">
        {onRemove ? (
          <button
            type="button"
            className="ui-btn ui-btn--danger-line"
            disabled={onRemove.disabled}
            data-testid={`${tid}-script-remove`}
            onClick={onRemove.run}
          >
            {onRemove.label}
          </button>
        ) : (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={disabled}
            data-testid={`${tid}-script-auto`}
            onClick={() => onMake('auto')}
          >
            {names[0]}
          </button>
        )}
        <button
          type="button"
          className="ui-btn ui-btn--line"
          disabled={disabled}
          aria-expanded={paste !== null}
          data-testid={`${tid}-script-paste`}
          onClick={() => setPaste(paste === null ? '' : null)}
        >
          {names[1]}
        </button>
        {running}
      </p>
      {paste !== null && (
        <div className="aud-paste">
          <label className="acc-field">
            <span>{pasteLabel}</span>
            <textarea
              className="ui-input"
              rows={6}
              value={paste}
              data-testid={`${tid}-paste-text`}
              onChange={(e) => setPaste(e.target.value)}
            />
          </label>
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={disabled || !paste.trim()}
            data-testid={`${tid}-paste-go`}
            onClick={() => onMake('paste')}
          >
            Canh thời gian theo âm
          </button>
        </div>
      )}
    </>
  );
}

/** Một nhóm dòng script (đoạn của một mốc). */
export interface LineGroup {
  key: string;
  head: ReactNode;
  /** Đang chọn. */
  on?: boolean;
  /** Đoạn chưa thuộc mốc nào. */
  free?: boolean;
  /** Chỉ số các dòng trong nhóm. */
  lines: number[];
}

/** Các dòng script: sửa chữ, Enter ngắt tại con trỏ, Backspace ở đầu dòng gộp với dòng trên (không xóa dòng). */
export function ScriptLinesEdit<L extends ScriptLine>({
  tid,
  lines,
  onChange,
  split,
  merge,
  onSplit,
  onMerge,
  onStructure,
  edit,
  multiline,
  body,
  after,
  groups,
  now,
  drop,
  onPick,
  listId = `${tid}-lines`,
}: {
  tid: string;
  lines: L[];
  /** Ô chữ tự xuống dòng (câu dài vẫn thấy trọn). */
  multiline?: boolean;
  /** Thay ô chữ của dòng (thẻ Phụ đề CC). */
  body?: (i: number) => ReactNode;
  /** Phần thêm cuối dòng. */
  after?: (i: number) => ReactNode;
  /** Chia dòng theo nhóm. */
  groups?: LineGroup[];
  /** Dòng đang phát. */
  now?: number;
  /** Dòng sẽ nhận mốc đang kéo. */
  drop?: number;
  /** Chọn một dòng: bấm giờ (`jump`) hoặc đưa con trỏ vào ô. */
  onPick?: (i: number, jump: boolean) => void;
  listId?: string;
  onChange: (next: L[]) => void;
  split?: (line: L, before: string, after: string) => [L, L];
  merge?: (a: L, b: L) => L;
  /** Thay cho `split` / `merge`: nơi gọi tự ghi (còn phải dời thứ gắn với dòng, ví dụ câu căn cứ). */
  onSplit?: (i: number, before: string, after: string) => void;
  onMerge?: (i: number) => void;
  /** Danh sách dòng sau khi ngắt / gộp, khi cần xử lý khác với gõ chữ; không có thì `onChange`. */
  onStructure?: (next: L[]) => void;
  /** Sửa chữ một dòng. */
  edit: (line: L, html: string) => L;
}) {
  const list = useRef<HTMLDivElement>(null);
  /** Dòng và vị trí con trỏ cần đặt sau khi ngắt / gộp. */
  const [caret, setCaret] = useState<{ i: number; at: number } | null>(null);
  useEffect(() => {
    if (!caret) return;
    const el = list.current?.querySelector<HTMLInputElement>(`[data-line="${caret.i}"]`);
    el?.focus();
    el?.setSelectionRange(caret.at, caret.at);
  }, [caret]);
  // Ô chữ nhiều dòng cao vừa nội dung.
  useLayoutEffect(() => {
    list.current?.querySelectorAll('textarea').forEach((el) => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight + 2}px`;
    });
  });
  const onKey = (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>, i: number) => {
    const el = e.currentTarget;
    const from = el.selectionStart ?? 0;
    const to = el.selectionEnd ?? from;
    if (e.key === 'Enter') {
      e.preventDefault();
      const [before, after] = [el.value.slice(0, from), el.value.slice(to)];
      if (onSplit) onSplit(i, before, after);
      else {
        const [a, b] = split!(lines[i], before, after);
        (onStructure ?? onChange)([...lines.slice(0, i), a, b, ...lines.slice(i + 1)]);
      }
      setCaret({ i: i + 1, at: 0 });
    } else if (e.key === 'Backspace' && i > 0 && from === 0 && to === 0) {
      e.preventDefault();
      if (onMerge) onMerge(i);
      else
        (onStructure ?? onChange)([
          ...lines.slice(0, i - 1),
          merge!(lines[i - 1], lines[i]),
          ...lines.slice(i + 1),
        ]);
      setCaret({ i: i - 1, at: lines[i - 1].html.length });
    }
  };
  const row = (i: number) => {
    const l = lines[i];
    const time = l.t1 > l.t0 ? clock(l.t0) : '—';
    const field = {
      className: 'ui-input',
      'aria-label': `Dòng ${i + 1}`,
      value: l.html,
      'data-line': i,
      'data-testid': `${tid}-line`,
      onKeyDown: (e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => onKey(e, i),
      onFocus: () => onPick?.(i, false),
      onChange: (e: { target: { value: string } }) => {
        const html = e.target.value.replace(/[\r\n]+/g, ' ');
        onChange(lines.map((x, k) => (k === i ? edit(x, html) : x)));
      },
    };
    return (
      <li
        key={i}
        data-row={i}
        data-now={now === i ? '1' : undefined}
        data-drop={drop === i ? '1' : undefined}
      >
        {onPick && l.t1 > l.t0 ? (
          <button
            type="button"
            className="aud-time aud-time--go"
            aria-label={`Tới ${time}`}
            data-testid={`${tid}-time`}
            onClick={() => onPick(i, true)}
          >
            {time}
          </button>
        ) : (
          <span className="aud-time">{time}</span>
        )}
        {body ? body(i) : multiline ? <textarea rows={1} {...field} /> : <input {...field} />}
        {after?.(i)}
      </li>
    );
  };
  return (
    <div className="aud-script" data-testid={listId} ref={list}>
      {groups ? (
        groups.map((g) => (
          <section
            key={g.key}
            className="vid-group"
            data-group={g.key}
            data-on={g.on ? '1' : undefined}
            data-free={g.free ? '1' : undefined}
          >
            {g.head}
            <ol className="aud-lines">{g.lines.map(row)}</ol>
          </section>
        ))
      ) : (
        <ol className="aud-lines">{lines.map((_, i) => row(i))}</ol>
      )}
    </div>
  );
}

export const blankQuestion = (type: QuestionType): AudioQuestion => ({
  id: newId('q'),
  q: '',
  options: Array.from({ length: OPTION_COUNT }, () => ''),
  answer: type === 'many' ? [] : 0,
});

/** Số câu, độ khó của lần gợi ý, và dạng câu chung của cả quiz. */
export function QuizSettings({
  tid,
  count,
  setCount,
  level,
  setLevel,
  type,
  onType,
  typeName = 'Dạng câu (cả quiz)',
}: {
  tid: string;
  typeName?: string;
  count: number;
  setCount: (n: number) => void;
  level: SuggestLevel;
  setLevel: (l: SuggestLevel) => void;
  type: QuestionType;
  onType: (t: QuestionType) => void;
}) {
  return (
    <>
      <label>
        Số câu{' '}
        <select
          className="ui-input"
          value={count}
          data-testid={`${tid}-count`}
          onChange={(e) => setCount(Number(e.target.value))}
        >
          {SUGGEST_COUNTS.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <label>
        Độ khó{' '}
        <select
          className="ui-input"
          value={level}
          data-testid={`${tid}-level`}
          onChange={(e) => setLevel(e.target.value as SuggestLevel)}
        >
          {(Object.keys(LEVEL_NAME) as SuggestLevel[]).map((k) => (
            <option key={k} value={k}>
              {LEVEL_NAME[k]}
            </option>
          ))}
        </select>
      </label>
      <label>
        {typeName}{' '}
        <select
          className="ui-input"
          value={type}
          data-testid={`${tid}-type`}
          onChange={(e) => onType(e.target.value as QuestionType)}
        >
          {(Object.keys(TYPE_NAME) as QuestionType[]).map((k) => (
            <option key={k} value={k}>
              {TYPE_NAME[k]}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

/** Đổi dạng câu của cả quiz; về "Chọn một" mà có câu nhiều đáp án đúng thì hỏi. false = người dùng thôi. */
export async function confirmType(quiz: AudioQuestion[], type: QuestionType) {
  if (type === 'many' || !quiz.some((q) => [q.answer].flat().length > 1)) return true;
  return ask(
    'Đổi quiz về "Chọn một"?',
    'Câu có nhiều đáp án đúng chỉ giữ đáp án đúng đầu tiên.',
    'Đổi dạng',
  );
}

/** Bật / tắt một đáp án đúng của câu "Chọn nhiều". */
const toggle = (marks: number[], k: number) =>
  marks.includes(k) ? marks.filter((a) => a !== k) : [...marks, k].sort((a, b) => a - b);

/** Ô chữ ngắn kèm dấu × mờ ở cuối: xóa nhanh chữ trong ô, không hỏi, hoàn tác được. */
export function Clearable({
  on,
  onClear,
  children,
}: {
  on?: boolean;
  onClear: () => void;
  children: ReactNode;
}) {
  return (
    <span className="clearbox">
      {children}
      {on && (
        <button
          type="button"
          className="clearbox__x"
          aria-label="Xóa chữ trong ô"
          title="Xóa chữ trong ô"
          onClick={(e) => {
            // Nằm trong <label> của đáp án: không để bấm lan sang ô đánh dấu.
            e.preventDefault();
            onClear();
          }}
        >
          ×
        </button>
      )}
    </span>
  );
}

/** Một câu của quiz: câu hỏi, bốn đáp án, đáp án đúng, câu script làm căn cứ. */
export function QuestionFields({
  tid,
  q,
  no,
  head,
  type,
  draft,
  lines,
  onChange,
  onDrop,
  onRegen,
  regenOff,
  extra,
  error = questionError(q),
  minOptions,
  onAddOption,
  onDropOption,
  clearable,
  onFocusField,
  marked,
}: {
  /** Ô chữ ngắn có dấu × xóa chữ (SPEC §11.8). */
  clearable?: boolean;
  /** Con trỏ vào ô câu hỏi (null) hoặc ô đáp án. */
  onFocusField?: (option: number | null) => void;
  /** Đáp án đang chọn: ô được tô. */
  marked?: number | null;
  /** Điều còn thiếu của câu; mặc định theo quiz 4 đáp án. */
  error?: string | null;
  /** Có thì thêm / xóa được đáp án, còn ít nhất ngần này (Audio). */
  minOptions?: number;
  onAddOption?: () => void;
  onDropOption?: (k: number) => void;
  tid: string;
  q: AudioQuestion;
  /** Số của câu (trong quiz, hoặc trong thẻ mốc). */
  no: number;
  /** Nhãn đầu câu thay cho "Câu n" (ảnh tương tác: Q1, Q2…). */
  head?: string;
  type: QuestionType;
  /** Câu AI gợi ý chưa lưu. */
  draft?: boolean;
  lines: ScriptLine[];
  onChange: (p: Partial<AudioQuestion>) => void;
  onDrop: () => void;
  onRegen?: () => void;
  regenOff?: boolean;
  /** Ô thêm ở hàng đầu (chọn mốc của câu). */
  extra?: ReactNode;
}) {
  const many = type === 'many';
  const marks = [q.answer].flat();
  return (
    <>
      <p className="acc-row">
        <b>{head ?? `Câu ${no}`}</b>
        {draft && <Badge tone="info">Nháp</Badge>}
        <span className="aud-grow" />
        {extra}
        {onRegen && (
          <button
            type="button"
            className="ui-btn ui-btn--line"
            disabled={regenOff}
            data-testid={`${tid}-regen`}
            onClick={onRegen}
          >
            Tạo lại
          </button>
        )}
        <IconButton icon="trash" label={`Xóa câu ${no}`} onClick={onDrop} />
      </p>
      <Clearable on={clearable && !!q.q} onClear={() => onChange({ q: '' })}>
        <input
          className="ui-input"
          aria-label={`Câu hỏi ${no}`}
          placeholder="Câu hỏi"
          value={q.q}
          data-testid={`${tid}-q`}
          onFocus={() => onFocusField?.(null)}
          onChange={(e) => onChange({ q: e.target.value })}
        />
      </Clearable>
      {q.options.map((o, k) => (
        <label key={k} className="aud-option">
          <input
            type={many ? 'checkbox' : 'radio'}
            name={`answer-${q.id}`}
            aria-label={
              many
                ? `Câu ${no}: ${'ABCD'[k]} là đáp án đúng`
                : `Đáp án đúng của câu ${no} là ${'ABCD'[k]}`
            }
            checked={marks.includes(k)}
            onChange={() => onChange({ answer: many ? toggle(marks, k) : k })}
          />
          <span>{'ABCD'[k]}</span>
          <Clearable
            on={clearable && !!o}
            onClear={() => onChange({ options: q.options.map((x, j) => (j === k ? '' : x)) })}
          >
            <input
              className="ui-input"
              aria-label={`Câu ${no}, đáp án ${'ABCD'[k]}`}
              value={o}
              data-testid={`${tid}-opt`}
              data-marked={marked === k ? '1' : undefined}
              onFocus={() => onFocusField?.(k)}
              onChange={(e) =>
                onChange({ options: q.options.map((x, j) => (j === k ? e.target.value : x)) })
              }
            />
          </Clearable>
          {onDropOption && (
            <IconButton
              icon="trash"
              label={`Xóa đáp án ${'ABCD'[k]} của câu ${no}`}
              disabled={q.options.length <= (minOptions ?? OPTION_COUNT)}
              data-testid={`${tid}-opt-drop`}
              onClick={() => onDropOption(k)}
            />
          )}
        </label>
      ))}
      {onAddOption && q.options.length < OPTION_COUNT && (
        <p className="acc-row">
          <button
            type="button"
            className="ui-btn ui-btn--line"
            data-testid={`${tid}-opt-add`}
            onClick={onAddOption}
          >
            + Thêm đáp án
          </button>
        </p>
      )}
      {q.line != null && lines[q.line] && (
        <p className="acc-muted" data-testid={`${tid}-source`}>
          Căn cứ ({clock(lines[q.line].t0)}): {plainText(lines[q.line].html)}
        </p>
      )}
      {error && <p className="aud-error">{error}</p>}
    </>
  );
}

// Ô chữ có nhắc tên học sinh: gõ `@` hiện danh sách em kèm avatar; chọn thì chèn `@Tên`. Các em đã nhắc hiện
// avatar ngay dưới ô.
import { useRef, useState } from 'react';
import { Avatar } from './OpsKit';

export interface Person {
  id: string;
  name: string;
}

export const foldName = (t: string) =>
  t.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

/** Chữ gửi phụ huynh: bỏ dấu `@` trước tên các em. */
export const withoutAt = (text: string, roster: Person[]) =>
  [...roster]
    .sort((a, b) => b.name.length - a.name.length)
    .reduce((t, p) => t.split(`@${p.name}`).join(p.name), text);

export function MentionList({
  roster,
  query,
  onPick,
}: {
  roster: Person[];
  query: string;
  onPick: (p: Person) => void;
}) {
  const list = roster.filter((p) => foldName(p.name).includes(foldName(query))).slice(0, 8);
  if (!list.length) return null;
  return (
    <ul className="mention-list" data-testid="mention-list">
      {list.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            // Giữ con trỏ trong ô đang gõ.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(p)}
          >
            <Avatar name={p.name} size={24} />
            {p.name}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function MentionArea({
  label,
  value,
  onChange,
  onBlur,
  roster,
  disabled,
  testId,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  roster: Person[];
  disabled?: boolean;
  testId?: string;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const read = (text: string, caret: number) => {
    const m = /@([^@\n]{0,30})$/.exec(text.slice(0, caret));
    setQuery(m ? m[1] : null);
  };
  const pick = (p: Person) => {
    const el = box.current;
    if (!el) return;
    const caret = el.selectionStart;
    const head = value.slice(0, caret).replace(/@[^@\n]{0,30}$/, `@${p.name} `);
    onChange(head + value.slice(caret));
    setQuery(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(head.length, head.length);
    });
  };
  const named = roster.filter((p) => value.includes(`@${p.name}`));
  return (
    <div className="mention-area">
      <label className="ops-field">
        <span className="ops-field__label">{label}</span>
        <textarea
          ref={box}
          className="ui-input ops-note-input"
          value={value}
          disabled={disabled}
          maxLength={4000}
          placeholder="Gõ @ để nhắc tên học sinh"
          data-testid={testId}
          onChange={(e) => {
            onChange(e.target.value);
            read(e.target.value, e.target.selectionStart);
          }}
          onBlur={() => {
            setQuery(null);
            onBlur?.();
          }}
        />
      </label>
      {query !== null && <MentionList roster={roster} query={query} onPick={pick} />}
      {named.length > 0 && (
        <span className="acc-row">
          {named.map((p) => (
            <span key={p.id} className="mention-chip" data-testid="mention-chip">
              <Avatar name={p.name} size={24} />
              {p.name}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

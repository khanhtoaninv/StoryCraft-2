// Ô Content của icon Thông tin (SPEC §11.7): chữ đậm, nghiêng và hai màu lấy từ token theme (đổi theme thì màu
// theo). Dán vào chỉ lấy chữ thường.
import { useRef, useState } from 'react';
import { cleanContent, CONTENT_MAX, TEXT_COLORS } from '../core/imageKit';
import { markTokens } from '../core/markColors';
import type { Theme } from '../core/types';
import { parseRich, plainText, serializeRuns } from '../lecture/rich';
import { applyInline, contentFromDom } from '../lecture/richEdit';
import { RichText } from '../lecture/RichText';
import { colorOf } from '../lecture/theme';

export function RichField({
  value,
  theme,
  disabled,
  onChange,
}: {
  value: string;
  theme: Theme;
  disabled?: boolean;
  onChange: (v: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const hue = markTokens(theme);
  const buttons = [
    { token: `token:color.${hue.blue}`, name: 'Chữ màu xanh' },
    { token: `token:color.${hue.red}`, name: 'Chữ màu đỏ' },
  ];
  // Vùng gõ tự giữ chữ; chỉ vẽ lại khi giá trị đổi từ ngoài (Hoàn tác, chọn icon khác).
  const [shown, setShown] = useState({ value, theme, n: 0 });
  const [sent, setSent] = useState(value);
  if (value !== sent || theme !== shown.theme) {
    setSent(value);
    setShown({ value, theme, n: shown.n + 1 });
  }
  const read = () => {
    if (!box.current) return;
    // Trình duyệt trả màu cố định: đổi về token khi trùng màu của theme.
    const runs = parseRich(contentFromDom(box.current, theme)).map((r) => ({
      ...r,
      color:
        TEXT_COLORS.find(
          (t) => r.color === t || colorOf(theme, t).toUpperCase() === r.color?.toUpperCase(),
        ) ?? undefined,
    }));
    const next = cleanContent(serializeRuns(runs));
    setSent(next);
    onChange(next);
  };
  const run = (cmd: Parameters<typeof applyInline>[0]) => {
    box.current?.focus();
    applyInline(cmd);
    read();
  };
  const length = plainText(value).length;
  return (
    <div className="img-rich">
      <div className="acc-row" role="toolbar" aria-label="Định dạng Content">
        {(['bold', 'italic'] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            className="ui-btn ui-btn--line"
            disabled={disabled}
            aria-label={kind === 'bold' ? 'Đậm' : 'Nghiêng'}
            title={kind === 'bold' ? 'Đậm (Ctrl+B)' : 'Nghiêng (Ctrl+I)'}
            data-testid={`image-${kind}`}
            // Giữ phần chữ đang bôi.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run({ kind })}
          >
            {kind === 'bold' ? <b>B</b> : <i>I</i>}
          </button>
        ))}
        {buttons.map(({ token: t, name }) => (
          <button
            key={t}
            type="button"
            className="ui-btn ui-btn--line"
            disabled={disabled}
            aria-label={name}
            title={name}
            data-testid="image-color"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run({ kind: 'color', value: colorOf(theme, t) })}
          >
            <span className="img-rich__swatch" style={{ color: colorOf(theme, t) }}>
              A
            </span>
          </button>
        ))}
      </div>
      <div
        key={shown.n}
        ref={box}
        className="ui-input img-rich__box"
        role="textbox"
        aria-multiline="true"
        aria-label="Content"
        data-testid="image-content"
        contentEditable={!disabled}
        suppressContentEditableWarning
        onInput={read}
        onPaste={(e) => {
          e.preventDefault();
          document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
        }}
        onDrop={(e) => e.preventDefault()}
      >
        <RichText content={shown.value} theme={theme} />
      </div>
      {length > CONTENT_MAX && (
        <p className="aud-error">
          Content dài {length} ký tự, tối đa {CONTENT_MAX}.
        </p>
      )}
    </div>
  );
}

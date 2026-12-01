// Ô Content của icon Thông tin (SPEC §11.7): chữ đậm, nghiêng và hai màu lấy từ token theme (đổi theme thì màu
// theo). Dán vào chỉ lấy chữ thường.
import { useRef, useState } from 'react';
import { cleanContent, CONTENT_MAX, HEADING_SIZES, TEXT_COLORS } from '../core/imageKit';
import { markTokens } from '../core/markColors';
import type { Theme } from '../core/types';
import { parseRich, plainText, serializeRuns } from '../lecture/rich';
import { applyInline, contentFromDom } from '../lecture/richEdit';
import { RichText } from '../lecture/RichText';
import { colorOf } from '../lecture/theme';

const HEADS = HEADING_SIZES.map((size, i) => ({ size, name: `H${i + 1}` }));

export function RichField({
  value,
  theme,
  disabled,
  onChange,
  full,
  fieldKey,
}: {
  /** Khóa để màn sửa đưa con trỏ vào ô. */
  fieldKey?: string;
  /** Hình ảnh: thêm H1–H3, gạch chân, một nút màu (chữ thường và 5 màu theme). */
  full?: boolean;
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
  const palette = [
    { token: 'token:color.ink', name: 'Chữ thường' },
    ...TEXT_COLORS.map((token, i) => ({
      token,
      name: ['Màu chính', 'Màu phụ', 'Màu nhấn', 'Màu đỏ', 'Màu xanh lá'][i],
    })),
  ];
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(palette[0].token);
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
    const next = cleanContent(serializeRuns(runs), full);
    setSent(next);
    onChange(next);
  };
  const run = (cmd: Parameters<typeof applyInline>[0]) => {
    box.current?.focus();
    applyInline(cmd);
    read();
  };
  /** Tiêu đề: cả dòng đang đứng (hoặc phần đang bôi) mang cỡ chữ của tiêu đề; bấm lại thì về chữ thường. */
  const head = (size: number) => {
    const el = box.current;
    const sel = getSelection();
    if (!el || !sel) return;
    if (!el.contains(sel.anchorNode)) el.focus();
    if (sel.isCollapsed) {
      sel.modify('move', 'backward', 'lineboundary');
      sel.modify('extend', 'forward', 'lineboundary');
    }
    const at = sel.anchorNode?.parentElement?.closest<HTMLElement>('[data-size]');
    const next = at && Number(at.dataset.size) === size ? 1 : size;
    document.execCommand('styleWithCSS', false, 'false');
    document.execCommand('fontSize', false, '7');
    el.querySelectorAll<HTMLElement>('font[size]').forEach((f) => {
      f.removeAttribute('size');
      f.querySelectorAll<HTMLElement>('[data-size]').forEach((x) => {
        delete x.dataset.size;
        x.style.fontSize = '';
      });
      f.dataset.size = String(next);
      f.style.fontSize = `${next}em`;
    });
    // Chữ nằm sẵn trong thẻ cỡ khác thì cỡ của thẻ ngoài thôi áp.
    for (const outer of el.querySelectorAll<HTMLElement>('[data-size] [data-size]')) {
      const parent = outer.parentElement?.closest<HTMLElement>('[data-size]');
      if (parent && parent !== el) {
        delete parent.dataset.size;
        parent.style.fontSize = '';
      }
    }
    read();
  };
  const length = plainText(value).length;
  const plain = (
    <>
      {(['bold', 'italic', ...(full ? (['underline'] as const) : [])] as const).map((kind) => {
        const name = kind === 'bold' ? 'Đậm' : kind === 'italic' ? 'Nghiêng' : 'Gạch chân';
        return (
          <button
            key={kind}
            type="button"
            className="ui-btn ui-btn--line"
            disabled={disabled}
            aria-label={name}
            title={`${name} (Ctrl+${kind[0].toUpperCase()})`}
            data-testid={`image-${kind}`}
            // Giữ phần chữ đang bôi.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run({ kind })}
          >
            {kind === 'bold' ? <b>B</b> : kind === 'italic' ? <i>I</i> : <u>U</u>}
          </button>
        );
      })}
    </>
  );
  return (
    <div className="img-rich">
      <div className="acc-row" role="toolbar" aria-label="Định dạng Content">
        {full &&
          HEADS.map((h) => (
            <button
              key={h.name}
              type="button"
              className="ui-btn ui-btn--line"
              disabled={disabled}
              aria-label={`Tiêu đề ${h.name.slice(1)}`}
              title={`Tiêu đề ${h.name.slice(1)}`}
              data-testid={`image-${h.name.toLowerCase()}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => head(h.size)}
            >
              {h.name}
            </button>
          ))}
        {plain}
        {full && (
          <span className="img-rich__pal">
            <button
              type="button"
              className="ui-btn ui-btn--line"
              disabled={disabled}
              aria-label="Màu chữ"
              title="Màu chữ"
              aria-haspopup="true"
              aria-expanded={open}
              data-testid="image-palette"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setOpen(!open)}
            >
              <span className="img-rich__dot" style={{ background: colorOf(theme, used) }} />
            </button>
            {open && (
              <span className="img-rich__palbox" role="group" aria-label="Chọn màu chữ">
                {palette.map((c) => (
                  <button
                    key={c.token}
                    type="button"
                    className="ui-btn ui-btn--line"
                    aria-label={c.name}
                    title={c.name}
                    aria-pressed={used === c.token}
                    data-testid="image-color"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setUsed(c.token);
                      setOpen(false);
                      run({ kind: 'color', value: colorOf(theme, c.token) });
                    }}
                  >
                    <span
                      className="img-rich__dot"
                      style={{ background: colorOf(theme, c.token) }}
                    />
                  </button>
                ))}
              </span>
            )}
          </span>
        )}
        {(full ? [] : buttons).map(({ token: t, name }) => (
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
        data-set={fieldKey}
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

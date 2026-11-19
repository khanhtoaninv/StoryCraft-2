// Vẽ chữ có định dạng trong dòng (SPEC §3): dùng chung cho Text, Nút, chữ của Content Card / Quiz Card.
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { inkFor } from '../core/autoColor';
import type { Theme } from '../core/types';
import { parseRich, type Run } from './rich';
import { colorOf } from './theme';

/**
 * Kiểu của nhãn ký hiệu tắt (SPEC §3, bản 2.2): màu theo màu chữ chứ không theo theme (không đặt `color`
 * nên nhãn thừa hưởng màu chữ của đoạn chứa nó), cỡ và bo theo chữ xung quanh.
 * `box` (và `task` cũ): ô chữ nhật bo góc nền là màu chữ (chữ trong ô do `paintTag` chọn); `outline`: ô bo góc nền trong suốt,
 * viền và số theo màu chữ; `ans`: chữ trong vòng tròn.
 */
export function tagStyle(kind: 'box' | 'outline' | 'task' | 'ans'): CSSProperties {
  const base: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxSizing: 'border-box',
    fontWeight: 700,
    fontSize: '0.8em',
    lineHeight: 1,
    verticalAlign: '0.1em',
    margin: '0 0.15em',
    whiteSpace: 'nowrap',
  };
  if (kind === 'ans')
    return {
      ...base,
      minWidth: '1.6em',
      height: '1.6em',
      borderRadius: '50%',
      border: '0.12em solid currentColor',
    };
  if (kind === 'outline')
    return {
      ...base,
      minWidth: '1.7em',
      height: '1.7em',
      padding: '0 0.5em',
      borderRadius: '0.4em',
      border: '0.12em solid currentColor',
    };
  return {
    ...base,
    minWidth: '1.7em',
    height: '1.7em',
    padding: '0 0.5em',
    borderRadius: '0.4em',
    background: 'currentColor',
  };
}

/** Màu dạng chức năng do trình duyệt trả về (ba số đầu là đỏ, lục, lam) → `#RRGGBB` (null nếu không đọc được). */
function cssToHex(css: string): string | null {
  const n = css.match(/\d+/g);
  if (!n || n.length < 3) return null;
  return `#${n
    .slice(0, 3)
    .map((v) => Number(v).toString(16).padStart(2, '0'))
    .join('')}`.toUpperCase();
}

/**
 * Chữ trong ô số / ô Task lấy màu tương phản với nền ô (= màu chữ hiện hành của nhãn): chọn trong giấy và mực
 * của theme màu đầu tiên đạt 4,5 : 1, không có thì màu tương phản cao nhất. Gọi sau khi vẽ và sau khi đổi màu chữ.
 */
export function paintTag(el: HTMLElement, theme: Theme): void {
  if (el.dataset.tag !== 'box' && el.dataset.tag !== 'task') return;
  const ink = cssToHex(getComputedStyle(el).color);
  if (!ink) return;
  const { paper, ink: dark } = theme.tokens.color;
  el.style.setProperty('-webkit-text-fill-color', inkFor(ink, [paper, dark]));
}

/** Nhãn ký hiệu tắt khi hiển thị: tự chọn màu chữ trong ô sau mỗi lần vẽ (màu chữ của đoạn có thể đổi). */
function TagChip({
  kind,
  theme,
  children,
}: {
  kind: 'box' | 'outline' | 'task' | 'ans';
  theme: Theme;
  children: ReactNode;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (ref.current) paintTag(ref.current, theme);
  });
  return (
    <span
      ref={ref}
      className="lt-tag"
      data-tag={kind}
      contentEditable={false}
      style={tagStyle(kind)}
    >
      {children}
    </span>
  );
}

/**
 * Một đoạn chữ với định dạng của nó (đậm, nghiêng, gạch chân, màu, cỡ). `text` thay chữ của đoạn
 * (khung Script vẽ từng mảnh của đoạn); `style` / `attrs` thêm vào thẻ ngoài cùng.
 */
export function runNode(
  r: Run,
  theme: Theme,
  key: number,
  text: string = r.text,
  style?: CSSProperties,
  attrs?: Record<string, string | undefined>,
): ReactNode {
  let node: ReactNode = text;
  if (r.u) node = <u>{node}</u>;
  if (r.i) node = <i>{node}</i>;
  if (r.b) node = <b>{node}</b>;
  // Ô trống (FreeQuiz kiểu Điền): giữ id và đáp án khác để sửa tại chỗ đọc lại được.
  if (r.blank)
    node = (
      <span
        className="lt-blank"
        data-blank={r.blank}
        data-ans={r.ans || undefined}
        data-kind={r.bkind}
        data-opts={(r.bkind && r.opts) || undefined}
      >
        {node}
      </span>
    );
  // Nhãn ký hiệu tắt: một khối liền, không sửa chữ bên trong (xóa cả nhãn).
  if (r.tag)
    node = (
      <TagChip kind={r.tag} theme={theme}>
        {node}
      </TagChip>
    );
  // Chip ngày: một khối liền, không sửa chữ bên trong (xóa cả chip).
  if (r.date)
    node = (
      <time dateTime={r.date} className="lt-date" data-doc-date contentEditable={false}>
        {node}
      </time>
    );
  // Liên kết mở ở tab mới (SPEC §6.12); trong vùng đang sửa trình duyệt không mở theo khi bấm.
  if (r.href)
    node = (
      <a href={r.href} target="_blank" rel="noopener noreferrer" data-doc-link data-open={r.open}>
        {node}
      </a>
    );
  if (!r.color && !r.size)
    return (
      <span key={key} style={style} {...attrs}>
        {node}
      </span>
    );
  return (
    <span
      key={key}
      data-color={r.color}
      data-size={r.size}
      {...attrs}
      style={{
        color: r.color ? colorOf(theme, r.color) : undefined,
        fontSize: r.size ? `${r.size}em` : undefined,
        ...style,
      }}
    >
      {node}
    </span>
  );
}

/** Các đoạn chữ có định dạng trong dòng. Giữ data-color / data-size để lúc sửa tại chỗ đọc lại được. */
export function RichText({ content, theme }: { content: string; theme: Theme }) {
  const runs = parseRich(content);
  if (runs.length === 1 && Object.keys(runs[0]).length === 1) return <>{runs[0].text}</>;
  return <>{runs.map((r, i) => runNode(r, theme, i))}</>;
}

// Vẽ chữ có định dạng trong dòng (SPEC §3): dùng chung cho Text, Nút, chữ của Content Card / Quiz Card.
import type { CSSProperties, ReactNode } from 'react';
import type { Theme } from '../core/types';
import { parseRich, type Run } from './rich';
import { colorOf } from './theme';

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
  // Ô trống (Quiz Freedom kiểu Điền): giữ id và đáp án khác để sửa tại chỗ đọc lại được.
  if (r.blank)
    node = (
      <span className="lt-blank" data-blank={r.blank} data-ans={r.ans || undefined}>
        {node}
      </span>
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

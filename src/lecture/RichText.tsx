// Vẽ chữ có định dạng trong dòng (SPEC §3): dùng chung cho Text, Nút, chữ của Content Card / Quiz Card.
import type { ReactNode } from 'react';
import type { Theme } from '../core/types';
import { parseRich } from './rich';
import { colorOf } from './theme';

/** Các đoạn chữ có định dạng trong dòng. Giữ data-color / data-size để lúc sửa tại chỗ đọc lại được. */
export function RichText({ content, theme }: { content: string; theme: Theme }) {
  const runs = parseRich(content);
  if (runs.length === 1 && Object.keys(runs[0]).length === 1) return <>{runs[0].text}</>;
  return (
    <>
      {runs.map((r, i) => {
        let node: ReactNode = r.text;
        if (r.u) node = <u>{node}</u>;
        if (r.i) node = <i>{node}</i>;
        if (r.b) node = <b>{node}</b>;
        if (!r.color && !r.size) return <span key={i}>{node}</span>;
        return (
          <span
            key={i}
            data-color={r.color}
            data-size={r.size}
            style={{
              color: r.color ? colorOf(theme, r.color) : undefined,
              fontSize: r.size ? `${r.size}em` : undefined,
            }}
          >
            {node}
          </span>
        );
      })}
    </>
  );
}

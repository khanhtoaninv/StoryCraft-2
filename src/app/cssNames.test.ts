// Thanh bên trình soạn (`sidebar.css`) giữ riêng các lớp của nó: tệp CSS khác định nghĩa trùng tên thì
// kiểu dáng lẫn sang nhau (0.12.50: hàng Task phình khi rê chuột, kéo đổi thứ tự không được).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const src = join(__dirname, '..');
const classes = (file: string) => {
  const css = readFileSync(join(src, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = css.match(/[^{}]+(?=\{)/g) ?? [];
  return new Set(selectors.flatMap((s) => s.match(/\.sb-[\w-]+/g) ?? []));
};

describe('tên lớp CSS của thanh bên', () => {
  it('không tệp CSS nào khác định nghĩa trùng', () => {
    const own = classes(join('app', 'sidebar.css'));
    const clash = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.css') && !f.endsWith('sidebar.css'))
      .flatMap((f) => [...classes(f)].filter((c) => own.has(c)).map((c) => `${f}: ${c}`));
    expect(own.size).toBeGreaterThan(0);
    expect(clash).toEqual([]);
  });
});

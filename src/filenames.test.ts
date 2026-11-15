// Chống lỗi trên Windows / macOS (hệ tệp không phân biệt hoa thường): hai tệp mã
// trùng tên khi bỏ đuôi và hoa thường (QuickMenu.tsx / quickMenu.ts) làm import
// không đuôi trỏ nhầm tệp. Mỗi tên gốc chỉ được có một tệp mã (.ts, .tsx, .js, .jsx).
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CODE = /\.(tsx?|jsx?|mts|mjs)$/;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (CODE.test(name)) out.push(p);
  }
  return out;
}

describe('tên tệp mã', () => {
  it('không có hai tệp trùng tên khi bỏ đuôi và hoa thường', () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const p of walk('src')) {
      const key = p.replace(CODE, '').toLowerCase();
      const prev = seen.get(key);
      if (prev) clashes.push(`${prev} ↔ ${p}`);
      else seen.set(key, p);
    }
    expect(clashes).toEqual([]);
  });
});

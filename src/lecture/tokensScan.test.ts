// Giao diện bài giảng chỉ lấy màu từ token theme (CLAUDE.md, SPEC §7): quét mã của lớp bài giảng, không
// cho mã màu viết cứng (#RRGGBB, rgb(), hsl()) trong thành phần và CSS. Màu hợp lệ đi qua `colorOf`,
// token, `currentColor`, `color-mix(… token …)`. Xem bảng docs/THEME-TOKEN-MAP.md.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = 'src/lecture';
/** Tệp được phép chứa mã màu: dữ liệu theme và tệp kiểm. */
const SKIP = (p: string) => p.includes('/themes/') || /\.test\.tsx?$/.test(p);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    // Windows nối bằng dấu gạch ngược; so tên bằng `/`.
    const p = join(dir, name).split(sep).join('/');
    if (statSync(p).isDirectory()) return files(p);
    return /\.(tsx?|css)$/.test(name) && !SKIP(p) ? [p] : [];
  });
}

/** Bỏ chú thích và biểu thức chính quy (mẫu nhận dạng mã màu không phải là màu). */
function strip(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')
    .replace(/\/(?![*/])(?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\\n])+\/[gimsuy]*/g, '""');
}

const COLOR = /#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b|\b(?:rgba?|hsla?)\(/g;

describe('lớp bài giảng không có mã màu viết cứng', () => {
  it('mọi tệp của src/lecture (trừ dữ liệu theme và tệp kiểm)', () => {
    const found: string[] = [];
    for (const p of files(ROOT)) {
      strip(readFileSync(p, 'utf8'))
        .split('\n')
        .forEach((line, i) => {
          for (const m of line.matchAll(COLOR)) found.push(`${p}:${i + 1}: ${m[0]}`);
        });
    }
    expect(found).toEqual([]);
  });
  // Đồng bộ 10, việc 12: CSS của lớp bài giảng (lecture.css, card.css, quiz.css…) cũng không dùng tên màu
  // cố định (white, black, red…) cho thuộc tính màu. Ngoại lệ: mặt nạ hình (`mask-image` dạng SVG chỉ dùng
  // độ trong của nét, màu không hiện ra). Màu thưởng / đúng / sai cố định của bộ màu nằm ở
  // `src/core/palette.ts` (lớp dữ liệu theme, ngoài phạm vi quét này).
  it('CSS không dùng tên màu cố định cho thuộc tính màu', () => {
    const NAMED =
      /^\s*(?:color|background(?:-color)?|border(?:-[a-z]+)*|outline(?:-color)?|fill|stroke|box-shadow|text-shadow|accent-color|caret-color|text-decoration-color)\s*:[^;]*\b(white|black|red|blue|green|gr[ae]y|yellow|orange|purple|pink|silver|navy)\b/;
    const found: string[] = [];
    for (const p of files(ROOT).filter((x) => x.endsWith('.css'))) {
      strip(readFileSync(p, 'utf8'))
        .split('\n')
        .forEach((line, i) => {
          const m = line.match(NAMED);
          if (m) found.push(`${p}:${i + 1}: ${m[1]}`);
        });
    }
    expect(files(ROOT).some((x) => x.endsWith('card/quiz.css'))).toBe(true);
    expect(found).toEqual([]);
  });
  it('bộ quét nhận ra mã màu và bỏ qua chú thích, biểu thức chính quy', () => {
    const hit = (s: string) => [...strip(s).matchAll(COLOR)].map((m) => m[0]);
    expect(hit("color: '#ff00aa'")).toEqual(['#ff00aa']);
    expect(hit('background: rgba(0, 0, 0, 0.3)')).toEqual(['rgba(']);
    expect(hit('// màu #ff00aa trong chú thích')).toEqual([]);
    expect(hit('const HEX = /^#[0-9a-fA-F]{6}$/;')).toEqual([]);
    expect(hit('color-mix(in srgb, currentColor 35%, transparent)')).toEqual([]);
  });
});

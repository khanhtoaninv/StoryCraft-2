// Mốc 10 đợt 13 (SPEC §12.3): CSS riêng của Task chỉ tác dụng trong khung Task, màu chỉ dùng biến theme, cấm
// @import, url(), position: fixed / sticky, !important; dòng vượt luật bị bỏ và báo.
import { describe, expect, it } from 'vitest';
import { cleanTaskCss, declarationIssue, taskScope } from './taskCss';

const S = taskScope('ly_1');

describe('CSS riêng của Task', () => {
  it('gắn tiền tố khung Task cho mọi bộ chọn; :scope / & là chính khung', () => {
    const r = cleanTaskCss(
      '.lt-obj, p { border-radius: 24px; }\n:scope { padding: 4px }\n&:hover { opacity: 0.9 }',
      S,
    );
    expect(r.issues).toEqual([]);
    expect(r.css).toBe(
      `${S} .lt-obj, ${S} p { border-radius: 24px; }\n${S} { padding: 4px; }\n${S}:hover { opacity: 0.9; }`,
    );
  });

  it('bỏ @import, url(), position fixed / sticky, !important và báo đúng dòng', () => {
    const src = [
      '@import "x.css";',
      '.a {',
      '  background: url(x.png);',
      '  position: fixed;',
      '  width: 10px !important;',
      '  position: sticky;',
      '  position: relative;',
      '}',
    ].join('\n');
    const r = cleanTaskCss(src, S);
    expect(r.css).toBe(`${S} .a { position: relative; }`);
    expect(r.issues.map((x) => [x.line, x.reason])).toEqual([
      [1, 'cấm @import'],
      [3, 'cấm url()'],
      [4, 'cấm position: fixed / sticky'],
      [5, 'cấm !important'],
      [6, 'cấm position: fixed / sticky'],
    ]);
  });

  it('màu chỉ dùng biến theme var(--t-…)', () => {
    expect(declarationIssue('color', 'var(--t-primary)')).toBeNull();
    expect(declarationIssue('border', '2px solid var(--t-line)')).toBeNull();
    expect(declarationIssue('background', 'transparent')).toBeNull();
    expect(declarationIssue('color', '#ff0000')).toContain('biến theme');
    expect(declarationIssue('color', 'red')).toContain('biến theme');
    expect(declarationIssue('box-shadow', '0 0 4px rgba(0,0,0,.2)')).toContain('biến theme');
    expect(declarationIssue('border-color', 'var(--ui-accent)')).toContain('biến theme');
    expect(declarationIssue('font-size', '24px')).toBeNull();
  });

  it('bỏ quy tắc @ có khối (@media, @keyframes) và chú thích', () => {
    const r = cleanTaskCss(
      '/* a { color: red } */\n@media (min-width: 1px) { .a { color: red } }\n.b { gap: 8px }',
      S,
    );
    expect(r.css).toBe(`${S} .b { gap: 8px; }`);
    expect(r.issues).toHaveLength(1);
    expect(r.issues[0].line).toBe(2);
  });
});

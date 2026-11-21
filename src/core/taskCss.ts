// CSS riêng của Task (mốc 10 đợt 13; SPEC §12.3). Hàm thuần.
// Luật: CSS chỉ tác dụng trong khung Task (mọi bộ chọn được gắn tiền tố khung Task); màu chỉ dùng biến theme
// (`var(--t-<tên màu>)`); cấm `@import` (và mọi quy tắc @), `url()`, `position: fixed / sticky`, `!important`.
// Dòng vượt luật bị bỏ và báo lại (số dòng, lý do).

export interface CssIssue {
  /** Dòng (đếm từ 1) trong CSS người dùng gõ. */
  line: number;
  text: string;
  reason: string;
}
export interface CleanCss {
  /** CSS đã gắn tiền tố khung Task và bỏ dòng vượt luật. */
  css: string;
  issues: CssIssue[];
}

/** Thuộc tính mang màu: giá trị chỉ được dùng biến theme và từ khóa không màu. */
const COLOR_PROPS =
  /^(color|background|background-color|border|border-(top|right|bottom|left)|border(-(top|right|bottom|left))?-color|outline|outline-color|fill|stroke|box-shadow|text-shadow|text-decoration|text-decoration-color|caret-color|accent-color|column-rule|column-rule-color)$/;
/** Từ khóa được phép trong giá trị của thuộc tính màu (không phải tên màu). */
const SAFE_WORDS = new Set([
  'none',
  'transparent',
  'currentcolor',
  'inherit',
  'initial',
  'unset',
  'revert',
  'solid',
  'dashed',
  'dotted',
  'double',
  'groove',
  'ridge',
  'inset',
  'outset',
  'hidden',
  'thin',
  'medium',
  'thick',
  'underline',
  'overline',
  'line-through',
  'wavy',
  'auto',
  'calc',
  'min',
  'max',
  'clamp',
]);
const UNIT = /^-?[\d.]+(px|em|rem|%|vh|vw|vmin|vmax|ch|ex|pt|cm|mm|in|s|ms|deg|fr)?$/;

/** Lý do một khai báo bị bỏ, hoặc null nếu hợp lệ. */
export function declarationIssue(prop: string, value: string): string | null {
  const p = prop.trim().toLowerCase();
  const v = value.trim().toLowerCase();
  if (!/^-?[a-z][a-z-]*$/.test(p)) return 'tên thuộc tính không hợp lệ';
  if (p.startsWith('--')) return 'không đặt biến mới';
  if (/!\s*important/.test(v)) return 'cấm !important';
  if (/url\s*\(/.test(v) || /expression\s*\(/.test(v)) return 'cấm url()';
  if (p === 'position' && /\b(fixed|sticky)\b/.test(v)) return 'cấm position: fixed / sticky';
  if (p === 'behavior' || p === '-moz-binding') return 'thuộc tính bị cấm';
  if (
    COLOR_PROPS.test(p) ||
    /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/.test(v)
  ) {
    if (/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\s*\(/.test(v))
      return 'màu chỉ được dùng biến theme var(--t-…)';
    if (COLOR_PROPS.test(p)) {
      const rest = v.replace(/var\(\s*--t-[a-z0-9-]+\s*\)/g, ' ').replace(/[(),/]/g, ' ');
      for (const w of rest.split(/\s+/).filter(Boolean)) {
        if (UNIT.test(w) || SAFE_WORDS.has(w)) continue;
        if (w.startsWith('var')) return 'chỉ dùng biến theme var(--t-…)';
        return 'màu chỉ được dùng biến theme var(--t-…)';
      }
    }
  }
  return null;
}

/** Gắn tiền tố `scope` cho từng bộ chọn (cách nhau dấu phẩy); `:scope` / `&` = chính khung Task. */
function scoped(selectors: string, scope: string): string {
  return selectors
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      if (s === ':scope' || s === '&') return scope;
      if (s.startsWith(':scope') || s.startsWith('&')) return scope + s.replace(/^(:scope|&)/, '');
      return `${scope} ${s}`;
    })
    .join(', ');
}

const lineAt = (text: string, index: number) => text.slice(0, index).split('\n').length;

/**
 * Lọc CSS người dùng: bỏ chú thích, quy tắc @ (kể cả `@import`), khai báo vượt luật; gắn tiền tố `scope` (bộ chọn
 * của khung Task) cho mọi bộ chọn. Không lồng quy tắc.
 */
export function cleanTaskCss(src: string, scope: string): CleanCss {
  const issues: CssIssue[] = [];
  const text = src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const out: string[] = [];
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    const at = text.indexOf('@', i);
    // Quy tắc @ đứng trước khối kế tiếp (hoặc không có khối): bỏ tới hết `;` hoặc hết khối của nó.
    if (at >= 0 && (open < 0 || at < open)) {
      const semi = text.indexOf(';', at);
      const blk = text.indexOf('{', at);
      let end: number;
      if (semi >= 0 && (blk < 0 || semi < blk)) end = semi + 1;
      else if (blk >= 0) {
        let depth = 0;
        end = blk;
        for (; end < text.length; end++) {
          if (text[end] === '{') depth++;
          else if (text[end] === '}' && --depth === 0) break;
        }
        end += 1;
      } else end = text.length;
      const rule = text.slice(at, end).trim().split('\n')[0];
      issues.push({
        line: lineAt(text, at),
        text: rule,
        reason: /^@import/i.test(rule) ? 'cấm @import' : 'không dùng quy tắc @',
      });
      i = end;
      continue;
    }
    if (open < 0) {
      const rest = text.slice(i).trim();
      if (rest)
        issues.push({
          line: lineAt(text, i + text.slice(i).search(/\S/)),
          text: rest.split('\n')[0],
          reason: 'thiếu khối { }',
        });
      break;
    }
    const close = text.indexOf('}', open);
    const sel = text.slice(i, open).trim();
    const body = text.slice(open + 1, close < 0 ? text.length : close);
    const bodyStart = open + 1;
    i = close < 0 ? text.length : close + 1;
    if (!sel) {
      issues.push({ line: lineAt(text, open), text: '{', reason: 'thiếu bộ chọn' });
      continue;
    }
    if (/[<>]\s*\/?\s*style|<\/?script/i.test(sel)) {
      issues.push({ line: lineAt(text, open), text: sel, reason: 'bộ chọn không hợp lệ' });
      continue;
    }
    const decls: string[] = [];
    let k = 0;
    for (const part of body.split(';')) {
      const start = bodyStart + k;
      k += part.length + 1;
      const d = part.trim();
      if (!d) continue;
      const colon = d.indexOf(':');
      const line = lineAt(text, start + part.search(/\S/));
      if (colon < 1) {
        issues.push({ line, text: d, reason: 'khai báo không hợp lệ' });
        continue;
      }
      const prop = d.slice(0, colon);
      const value = d.slice(colon + 1);
      const why = declarationIssue(prop, value);
      if (why) issues.push({ line, text: d, reason: why });
      else decls.push(`${prop.trim().toLowerCase()}: ${value.trim()};`);
    }
    if (decls.length) out.push(`${scoped(sel, scope)} { ${decls.join(' ')} }`);
  }
  return { css: out.join('\n'), issues };
}

/** Bộ chọn khung của một Task khi vẽ (layer Task có `data-layer`). */
export const taskScope = (taskId: string) => `[data-layer="${taskId.replace(/["\\]/g, '')}"]`;

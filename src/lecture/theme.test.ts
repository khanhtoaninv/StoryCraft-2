import { describe, expect, it } from 'vitest';
import type { Obj, Theme } from '../core/types';
import { contentsOf, resolveStyle, textOf, themeDefaults } from './style';
import {
  BUILTIN_THEMES,
  checkTheme,
  colorOf,
  contrast,
  DEFAULT_THEME,
  newerBuiltin,
  parseThemeJson,
  readableOn,
  spaceOf,
  speakerColors,
} from './theme';

const frame = { ratio: '16:9' as const, w: 1920, h: 1080 };
const ocean = BUILTIN_THEMES.find((t) => t.id === 'ocean') as Theme;
const warm = BUILTIN_THEMES.find((t) => t.id === 'default') as Theme;
const text = (style?: Obj['style']): Obj => ({
  id: 't',
  type: 'text',
  name: 't',
  x: 0,
  y: 0,
  w: 400,
  h: 100,
  text: 'a',
  style,
});
const button: Obj = { id: 'b', type: 'button', name: 'b', x: 0, y: 0, w: 300, h: 100, text: 'a' };

describe('theme (mốc 4)', () => {
  it('có ba theme có sẵn; Soft Mono và Biển đêm khác hẳn nhau về màu và font', () => {
    expect(BUILTIN_THEMES).toHaveLength(3);
    expect(ocean.tokens.color.paper).not.toBe(DEFAULT_THEME.tokens.color.paper);
    expect(ocean.tokens.color.primary).not.toBe(DEFAULT_THEME.tokens.color.primary);
    expect(ocean.tokens.font.body).not.toBe(DEFAULT_THEME.tokens.font.body);
  });
  it('theme có sẵn đều qua được kiểm hợp lệ, không phải bù khóa', () => {
    for (const t of BUILTIN_THEMES) {
      const res = checkTheme(structuredClone(t));
      expect(res).toMatchObject({ ok: true, filled: [] });
    }
  });
  it('tham chiếu màu: token, tên vai trò, mã màu', () => {
    expect(colorOf(DEFAULT_THEME, 'token:color.primary')).toBe('#18181B');
    expect(colorOf(DEFAULT_THEME, 'primary')).toBe('#18181B');
    expect(colorOf(DEFAULT_THEME, '#123456')).toBe('#123456');
    expect(colorOf(DEFAULT_THEME, undefined, 'paper')).toBe('#F4F4F5');
  });
  it('khoảng cách theo token co theo khung, số thì giữ nguyên', () => {
    expect(spaceOf(DEFAULT_THEME, 'token:space.md', 1)).toBe(20);
    expect(spaceOf(DEFAULT_THEME, 'token:space.md', 0.5)).toBe(10);
    expect(spaceOf(DEFAULT_THEME, 33, 0.5)).toBe(33);
  });
  it('đối tượng lấy mặc định từ token; đổi theme thì đổi theo', () => {
    const a = resolveStyle(text(), DEFAULT_THEME, frame);
    const b = resolveStyle(text(), ocean, frame);
    expect(a.color).toBe(DEFAULT_THEME.tokens.color.ink);
    expect(b.color).toBe(ocean.tokens.color.ink);
    expect(a.fontFamily).toContain('Inter');
    expect(b.fontFamily).toContain('Lexend');
    expect(a.fontSize).toBe(50);
    expect(b.fontSize).toBe(46);
    // Nút mặc định nền trắng (token card), chữ / viền ink (đồng bộ 10).
    expect(resolveStyle(button, DEFAULT_THEME, frame).fill).toBe(DEFAULT_THEME.tokens.color.card);
    expect(resolveStyle(button, ocean, frame).fill).toBe(ocean.tokens.color.card);
  });
  it('ô chỉnh riêng giữ nguyên khi đổi theme; ô khác vẫn theo theme', () => {
    const o = text({ color: '#FF0000', size: 'L' });
    const a = resolveStyle(o, DEFAULT_THEME, frame);
    const b = resolveStyle(o, ocean, frame);
    expect(a.color).toBe('#FF0000');
    expect(b.color).toBe('#FF0000');
    expect(a.fontSize).toBe(87);
    expect(b.fontSize).toBe(80);
  });
  it('chỉnh riêng bằng token vẫn theo theme mới', () => {
    const o = text({ color: 'token:color.accent' });
    expect(resolveStyle(o, DEFAULT_THEME, frame).color).toBe(DEFAULT_THEME.tokens.color.accent);
    expect(resolveStyle(o, ocean, frame).color).toBe(ocean.tokens.color.accent);
  });
  it('cỡ chữ co theo khung; chữ dưới 24 px (khung 1080) bị đánh dấu nhỏ', () => {
    expect(resolveStyle(text({ size: 23 }), DEFAULT_THEME, frame).small).toBe(true);
    expect(resolveStyle(text({ size: 24 }), DEFAULT_THEME, frame).small).toBe(false);
    expect(resolveStyle(text(), DEFAULT_THEME, frame).small).toBe(false);
  });
  it('mặc định của Block là trong suốt, không viền', () => {
    const block: Obj = {
      id: 'k',
      type: 'block',
      name: 'k',
      x: 0,
      y: 0,
      w: 10,
      h: 10,
      layout: { mode: 'flex' },
    };
    expect(themeDefaults(block, DEFAULT_THEME, frame)).toMatchObject({
      fill: 'none',
      borderW: 0,
      shadow: 'none',
    });
  });
});

describe('giá trị suy ra và kiểu chữ bổ sung (mốc 4, SPEC §7.3)', () => {
  it('màu chữ theo theme tự đổi cho đủ tương phản trên nền của đối tượng', () => {
    const dark = resolveStyle(text({ fill: 'token:color.ink' }), DEFAULT_THEME, frame);
    expect(dark.color).not.toBe(DEFAULT_THEME.tokens.color.ink);
    expect(contrast(dark.color, dark.fill!)).toBeGreaterThanOrEqual(4.5);
    // Nền sáng thì giữ màu chữ của theme.
    expect(resolveStyle(text({ fill: 'token:color.card' }), DEFAULT_THEME, frame).color).toBe(
      DEFAULT_THEME.tokens.color.ink,
    );
    // Không có nền thì không đổi.
    expect(resolveStyle(text(), DEFAULT_THEME, frame).color).toBe(DEFAULT_THEME.tokens.color.ink);
  });
  it('màu chữ đã chỉnh riêng thì không tự đổi', () => {
    const r = resolveStyle(
      text({ fill: 'token:color.ink', color: '#222222' }),
      DEFAULT_THEME,
      frame,
    );
    expect(r.color).toBe('#222222');
  });
  it('viền chữ và bóng chữ: mặc định không có, bật thì lấy bóng từ theme', () => {
    const a = resolveStyle(text(), DEFAULT_THEME, frame);
    expect([a.textStroke, a.textShadow]).toEqual([0, 'none']);
    const b = resolveStyle(text({ textStroke: 4, textShadow: 'soft' }), DEFAULT_THEME, frame);
    expect(b.textStroke).toBe(4);
    expect(b.textShadow).toBe(DEFAULT_THEME.tokens.shadow!.soft);
    expect(resolveStyle(text({ textShadow: 'soft' }), ocean, frame).textShadow).toBe(
      ocean.tokens.shadow!.soft,
    );
  });
  it('nhiều nội dung: kiểu tính theo nội dung đang hiện, chữ thuần bỏ định dạng', () => {
    const o: Obj = { ...text(), text: ['một', '<b>hai</b>'] };
    expect(contentsOf(o)).toHaveLength(2);
    expect(textOf(o, 1)).toBe('hai');
    expect(textOf(o, 9)).toBe('hai');
    expect(textOf({ ...text(), text: 'đơn' })).toBe('đơn');
  });
  it('Hình tròn theo hình đang hiện', () => {
    const img: Obj = {
      id: 'i',
      type: 'image',
      name: 'i',
      x: 0,
      y: 0,
      w: 200,
      h: 100,
      img: { shape: 'circle', items: [{}, {}] },
    };
    // Dạng là của cả khối (đồng bộ 10): mọi hình cùng tròn.
    expect(resolveStyle(img, DEFAULT_THEME, frame, 1).radius).toBe(50);
    expect(resolveStyle(img, DEFAULT_THEME, frame, 0).radius).toBe(50);
    img.img = { items: [{}, {}] };
    expect(resolveStyle(img, DEFAULT_THEME, frame, 0).radius).toBeLessThan(50);
  });
});

describe('nhập theme (mốc 4, SPEC §7.4)', () => {
  it('thiếu khóa thì lấy theme mặc định và báo khóa đã bù', () => {
    const t = structuredClone(ocean) as Theme;
    delete (t.tokens as Record<string, unknown>).lesson;
    delete (t.tokens.space as Record<string, unknown>).xl;
    const res = checkTheme(t);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.filled).toEqual(expect.arrayContaining(['tokens.lesson', 'tokens.space.xl']));
    expect(res.theme.tokens.lesson).toEqual(DEFAULT_THEME.tokens.lesson);
    expect(res.theme.tokens.space.xl).toBe(DEFAULT_THEME.tokens.space.xl);
    expect(res.theme.tokens.color.paper).toBe(ocean.tokens.color.paper);
  });
  it('thiếu cả nhóm tokens thì thành theme mặc định', () => {
    const res = checkTheme({ id: 'x', name: 'X', version: 1 });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.theme.tokens).toEqual(DEFAULT_THEME.tokens);
  });
  it('sai kiểu giá trị thì từ chối', () => {
    const t = structuredClone(ocean) as Theme;
    (t.tokens.space as Record<string, unknown>).md = 'to';
    const res = checkTheme(t);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors.join()).toContain('tokens.space.md');
  });
  it('mã màu sai thì từ chối', () => {
    const t = structuredClone(ocean) as Theme;
    t.tokens.color.ink = 'đỏ';
    expect(checkTheme(t).ok).toBe(false);
  });
  it('tương phản chữ / nền không đạt thì từ chối', () => {
    const t = structuredClone(DEFAULT_THEME) as Theme;
    t.tokens.color.ink = '#EEEEEE';
    const res = checkTheme(t);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.errors[0]).toContain('Tương phản');
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 0);
  });
  it('không phải JSON / không phải đối tượng thì từ chối', () => {
    expect(parseThemeJson('{').ok).toBe(false);
    expect(parseThemeJson('[]').ok).toBe(false);
  });
  it('phát hiện theme có sẵn có bản mới hơn', () => {
    expect(newerBuiltin({ ...DEFAULT_THEME, version: 0 })?.id).toBe('soft-mono');
    expect(newerBuiltin(DEFAULT_THEME)).toBeNull();
    expect(newerBuiltin({ ...DEFAULT_THEME, id: 'custom', version: 0 })).toBeNull();
  });
});

describe('theme có sẵn (SPEC §7.4 bản 2.4)', () => {
  it('Soft Mono là mặc định, đứng đầu; Ấm áp giữ id "default" bản 1; có Biển đêm', () => {
    expect(BUILTIN_THEMES.map((t) => t.id)).toEqual(['soft-mono', 'default', 'ocean']);
    expect(DEFAULT_THEME).toBe(BUILTIN_THEMES[0]);
    expect(DEFAULT_THEME.name).toBe('Soft Mono');
    expect(warm.name).toBe('Ấm áp');
    expect(warm.version).toBe(1);
    // Course cũ (bản sao theme "default" bản 1) không bị hỏi "Cập nhật theme".
    expect(newerBuiltin({ ...warm, name: 'Mặc định' })).toBeNull();
  });
  it('Soft Mono: font Inter; hình khối giữ như Ấm áp', () => {
    expect(DEFAULT_THEME.tokens.font).toEqual({ heading: 'Inter', body: 'Inter', quiz: 'Inter' });
    for (const k of ['radius', 'border', 'space', 'text', 'card', 'frame', 'motion'] as const)
      expect(DEFAULT_THEME.tokens[k]).toEqual(warm.tokens[k]);
  });
  it('mọi theme có sẵn: mọi cặp chữ / nền đạt 4,5 : 1', () => {
    const pairs = [
      ['ink', 'paper'],
      ['ink', 'card'],
      ['muted', 'paper'],
      ['muted', 'card'],
      ['onPrimary', 'primary'],
      ['onSecondary', 'secondary'],
      ['onAccent', 'accent'],
      ['onReward', 'reward'],
      ['onSuccess', 'success'],
      ['onDanger', 'danger'],
    ];
    for (const t of BUILTIN_THEMES) {
      const c = t.tokens.color;
      for (const [fg, bg] of pairs) expect(contrast(c[fg], c[bg])).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('màu Auto (readableOn)', () => {
  it('đủ tương phản thì giữ màu cũ; không đủ thì lấy màu đầu tiên trong danh sách đạt ngưỡng', () => {
    expect(readableOn('#1E293B', '#FFFFFF', ['#FFFFFF'], 4.5)).toBe('#1E293B');
    expect(readableOn('#1E293B', '#0F172A', ['#334155', '#FFFFFF'], 4.5)).toBe('#FFFFFF');
  });
  it('không có màu nào đạt thì lấy màu tương phản cao nhất; nền không phải mã màu thì giữ nguyên', () => {
    expect(readableOn('#777777', '#808080', ['#000000', '#7F7F7F'], 21)).toBe('#000000');
    expect(readableOn('#1E293B', 'transparent', ['#FFFFFF'], 4.5)).toBe('#1E293B');
  });
});

describe('màu nút loa (SPEC §10.2, bản 1.4)', () => {
  const c = DEFAULT_THEME.tokens.color;
  it('khối có màu nền thì nút theo màu khối; khối ảnh / không nền thì một kiểu theo theme', () => {
    const base = speakerColors(DEFAULT_THEME, null, false);
    for (const behind of [c.paper, c.card, c.ink, '#2563EB', '#F3D34A']) {
      const s = speakerColors(DEFAULT_THEME, behind, false);
      expect(s.bg).toBe(behind);
      expect(contrast(s.fg, s.bg)).toBeGreaterThanOrEqual(4.5);
    }
    // Không nền: nền tách được khỏi nền slide của theme; biểu tượng dễ đọc; có bóng.
    expect(contrast(base.bg, c.paper)).toBeGreaterThanOrEqual(3);
    expect(contrast(base.fg, base.bg)).toBeGreaterThanOrEqual(4.5);
    expect(base.shadow).toContain(c.ink);
  });
  it('nền là accent khi accent tách được khỏi nền slide; không thì đổi (cho mọi nút) sang ink / card', () => {
    const s = speakerColors(DEFAULT_THEME, null, false);
    if (contrast(c.accent, c.paper) >= 3) expect(s.bg).toBe(c.accent);
    const same = structuredClone(DEFAULT_THEME);
    same.tokens.color.accent = same.tokens.color.paper;
    const t = speakerColors(same, null, false);
    expect(t.bg).not.toBe(same.tokens.color.paper);
    expect(contrast(t.bg, same.tokens.color.paper)).toBeGreaterThanOrEqual(3);
    if (contrast(c.onAccent, t.bg) < 3) expect(t.border).toBe(c.ink);
    for (const th of BUILTIN_THEMES) {
      const x = speakerColors(th, null, false);
      expect(contrast(x.bg, th.tokens.color.paper)).toBeGreaterThanOrEqual(3);
    }
  });
  it('đang phát: đảo màu (nền = màu icon, icon = màu nền), không còn nền đỏ', () => {
    const off = speakerColors(DEFAULT_THEME, c.paper, false);
    const on = speakerColors(DEFAULT_THEME, c.paper, true);
    expect(on.bg).toBe(off.fg);
    expect(on.fg).toBe(off.bg);
    expect(on.bg).not.toBe(c.danger);
  });
});

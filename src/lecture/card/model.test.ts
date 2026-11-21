// Mô hình Content Card (CARD-QUIZ-CHI-TIET §1–2): mẫu, phần, đổi mẫu không mất nội dung, hình thức theo theme.
import { describe, expect, it } from 'vitest';
import { newCourse, newLayer } from '../../core/courseOps';
import type { Obj } from '../../core/types';
import { validateCourse } from '../../core/validate';
import { BUILTIN_THEMES, contrast as contrastOf, DEFAULT_THEME } from '../theme';
import { hideOrder } from './kit';
import {
  applyPreset,
  CARD_FORMS,
  CARD_PRESETS,
  clampScale,
  diagramCount,
  diagramFrom,
  diagramTexts,
  FORM_PARTS,
  getPath,
  lookVars,
  makeCard,
  partOn,
  presetsOf,
  resolveLook,
  setPath,
  type DiagramData,
} from './model';
import { makeQuiz, QUIZ_PRESETS } from './quizModel';

const ocean = BUILTIN_THEMES.find((t) => t.id === 'ocean')!;

describe('mẫu Content Card', () => {
  it('đủ 6 dạng (0.10.27 thêm Card Đọc), mỗi dạng có mẫu khởi đầu', () => {
    expect(CARD_FORMS.map((f) => f.id)).toEqual([
      'media',
      'info',
      'compare',
      'flash',
      'diagram',
      'read',
    ]);
    for (const f of CARD_FORMS) expect(presetsOf(f.id).length).toBeGreaterThan(0);
    expect(presetsOf('media').map((p) => p.name)).toEqual([
      'Ảnh trên',
      'Ảnh trái',
      'Ảnh phủ chữ',
      'Video',
      'Từ vựng',
    ]);
  });
  it('card tạo từ mẫu bật đúng các phần của mẫu', () => {
    for (const p of CARD_PRESETS) {
      const card = makeCard(p.id);
      expect(card.form).toBe(p.form);
      for (const d of FORM_PARTS[p.form]) expect(partOn(card, d.key)).toBe(p.parts.includes(d.key));
    }
  });
  it('mọi card / quiz tạo từ mẫu đều hợp lệ với schema của course', () => {
    const course = newCourse('Kiểm', '16:9', DEFAULT_THEME);
    const base: Omit<Obj, 'id' | 'type'> = { name: 'x', x: 0, y: 0, w: 400, h: 300 };
    const layer = newLayer(false, 'card');
    CARD_PRESETS.forEach((p, i) =>
      layer.objects.push({
        ...base,
        id: `c${i}`,
        type: 'contentCard',
        card: makeCard(p.id) as never,
      }),
    );
    QUIZ_PRESETS.forEach((p, i) =>
      layer.objects.push({ ...base, id: `q${i}`, type: 'quizCard', quiz: makeQuiz(p.id) as never }),
    );
    course.scenes[0].slides[0].layers.push(layer);
    const v = validateCourse(course);
    expect(v.ok ? [] : v.errors).toEqual([]);
  });
  it('đổi mẫu trong cùng dạng không mất nội dung đã nhập', () => {
    const card = makeCard('media-vertical');
    card.text = { ...card.text, title: 'Dog', sub: 'A friendly pet', chip: 'Animal' };
    card.media = { img: 'asset:a1' };
    const vocab = applyPreset(card, 'media-vocab');
    expect(vocab).toMatchObject({ preset: 'media-vocab', layout: 'column' });
    expect(partOn(vocab, 'sub')).toBe(false); // mẫu mới không dùng: chỉ ẩn
    expect(partOn(vocab, 'aud')).toBe(true);
    expect(vocab.text).toMatchObject({ title: 'Dog', sub: 'A friendly pet', chip: 'Animal' });
    expect(vocab.media?.img).toBe('asset:a1');
    const back = applyPreset(vocab, 'media-horizontal');
    expect(back.layout).toBe('row');
    expect(partOn(back, 'sub')).toBe(true);
    expect(back.text?.sub).toBe('A friendly pet');
  });
  it('đổi kiểu sơ đồ giữ nguyên chữ các ô', () => {
    const spider = makeCard('diagram-spider');
    const texts = diagramTexts(spider.diagram!);
    expect(texts).toEqual(['Animals', 'dog', 'cat', 'bird', 'fish']);
    const tree = applyPreset(spider, 'diagram-tree').diagram!;
    expect(tree.kind).toBe('tree');
    expect(diagramTexts(tree)).toEqual(texts);
    const flow = applyPreset({ ...spider, diagram: tree }, 'diagram-flow').diagram!;
    expect(diagramTexts(flow)).toEqual(texts);
  });
  it('số nhánh / vòng / bước nằm trong giới hạn của kiểu', () => {
    const many = Array.from({ length: 12 }, (_, i) => `n${i}`);
    expect(diagramCount(diagramFrom('spider', many))).toBe(8);
    expect(diagramCount(diagramFrom('spider', ['tâm']))).toBe(3);
    expect(diagramCount(diagramFrom('flow', many))).toBe(6);
    const venn = diagramFrom('venn', ['chung', 'a', 'b', 'c']) as DiagramData;
    expect((venn.nodes as { pos: string }[]).map((n) => n.pos)).toEqual(['B', 'L', 'R', 'D']);
    expect(diagramCount(diagramFrom('venn', ['chung', 'a', 'b'], 2))).toBe(2);
  });
});

describe('tràn và co đều', () => {
  it('thứ tự ẩn khi tràn: pri lớn nhất trước, pri 0 và phần trên ảnh không bao giờ ẩn', () => {
    const order = hideOrder(FORM_PARTS.media, () => true);
    expect(order.slice(0, 2).sort()).toEqual(['meta', 'sub']);
    expect(order[order.length - 1]).toBe('img');
    expect(order).not.toContain('title');
    expect(order).not.toContain('corner');
    expect(hideOrder(FORM_PARTS.media, (k) => k === 'title' || k === 'chip')).toEqual(['chip']);
  });
  it('hệ số co giới hạn trong 0,5–4', () => {
    expect(clampScale(0.1)).toBe(0.5);
    expect(clampScale(9)).toBe(4);
    expect(clampScale(1.234)).toBe(1.23);
  });
  it('chữ nhỏ nhất: hệ số dưới 1,0 thì dưới ngưỡng 24 px ở khung 1080', () => {
    const frame = { ratio: '16:9' as const, w: 1920, h: 1080 };
    // Course cũ (theme chưa có `type`): thang 16 × scale.
    const old = structuredClone(DEFAULT_THEME);
    delete (old.tokens as Record<string, unknown>).type;
    expect(lookVars(old, frame, 1.5, {}, 'card')).toMatchObject({ fontPx: 24, small: false });
    expect(lookVars(old, frame, 1, {}, 'card').small).toBe(false);
    expect(lookVars(old, frame, 0.9, {}, 'card').small).toBe(true);
    // Course mới (có `type`): thân = vai trò Thân (32), scale 1,5 = × 1; cảnh báo theo scale người soạn đặt.
    expect(lookVars(DEFAULT_THEME, frame, 1.5, {}, 'card')).toMatchObject({
      fontPx: 32,
      small: false,
    });
    expect(lookVars(DEFAULT_THEME, frame, 0.9, {}, 'card').small).toBe(true);
  });
});

describe('hình thức lấy từ theme, chỉnh riêng đè lên', () => {
  it('theme khác thì màu / bo / đệm khác; không có giá trị cứng', () => {
    const a = resolveLook(DEFAULT_THEME, {}, 'card', 1.5);
    const b = resolveLook(ocean, {}, 'card', 1.5);
    expect(a.fill).toBe(DEFAULT_THEME.tokens.color.card);
    expect(b.fill).toBe(ocean.tokens.color.card);
    expect(a.radius).toBe(20);
    expect(b.radius).toBe(8);
    expect(b.upper).toBe(true);
    expect(a.onAccent).toBe(DEFAULT_THEME.tokens.color.onPrimary);
  });
  it('chỉnh riêng (`look`) đè lên theme; bỏ chỉnh riêng thì về theme', () => {
    const l = resolveLook(DEFAULT_THEME, { fill: 'token:color.reward', radius: 4 }, 'card', 1.5);
    expect(l.fill).toBe(DEFAULT_THEME.tokens.color.reward);
    expect(l.radius).toBe(4);
    expect(resolveLook(DEFAULT_THEME, {}, 'card', 1.5).radius).toBe(20);
  });
  it('quiz lấy màu nhấn và bo từ nhóm quiz của theme', () => {
    const l = resolveLook(DEFAULT_THEME, {}, 'quiz', 1.5);
    expect(l.accent).toBe(DEFAULT_THEME.tokens.color.primary);
    expect(l.radius).toBe(20);
  });
});

describe('đường dẫn vào dữ liệu card', () => {
  it('đọc và đặt theo đường dẫn, tự tạo nhánh thiếu', () => {
    const root: Record<string, unknown> = { text: { tags: ['a', 'b'] } };
    setPath(root, 'text.tags.1', 'c');
    setPath(root, 'flash.front.text', 'cat');
    setPath(root, 'questions.0.prompt', 'Hỏi');
    expect(getPath(root, 'text.tags')).toEqual(['a', 'c']);
    expect(getPath(root, 'flash.front.text')).toBe('cat');
    expect(Array.isArray(root.questions)).toBe(true);
    expect(getPath(root, 'a.b.c')).toBeUndefined();
  });
});

describe('màu chữ / màu nhấn Auto của card (0.6.14)', () => {
  it('nền tối: chữ và màu nhấn chưa chỉnh riêng tự đổi cho dễ đọc', () => {
    const c = DEFAULT_THEME.tokens.color;
    const l = resolveLook(DEFAULT_THEME, { fill: c.ink }, 'card', 1);
    expect(l.ink).not.toBe(c.ink);
    expect(contrastOf(l.ink, c.ink)).toBeGreaterThanOrEqual(4.5);
    expect(contrastOf(l.accent, c.ink)).toBeGreaterThanOrEqual(3);
  });
  it('đã chỉnh riêng màu chữ thì giữ đúng màu đã chọn', () => {
    const c = DEFAULT_THEME.tokens.color;
    const l = resolveLook(DEFAULT_THEME, { fill: c.ink, ink: c.ink }, 'card', 1);
    expect(l.ink).toBe(c.ink);
  });
  it('nền theme mặc định: giữ màu chữ của theme', () => {
    const l = resolveLook(DEFAULT_THEME, {}, 'card', 1);
    expect(l.ink).toBe(DEFAULT_THEME.tokens.color.ink);
  });
});

describe('kiểm tay lần 4 (0.6.22): khoảng Quiz Card, màu nhãn Auto', () => {
  const frame = { ratio: '16:9' as const, w: 1920, h: 1080 };
  it('Quiz Card: khoảng mặc định là space.md; Content Card giữ card.gap', () => {
    const t = DEFAULT_THEME.tokens;
    const q = resolveLook(DEFAULT_THEME, {}, 'quiz', 1.5);
    const c = resolveLook(DEFAULT_THEME, {}, 'card', 1.5);
    expect(q.gap / q.pad).toBeCloseTo(t.space.md / (t.card as { pad: number }).pad, 5);
    expect(c.gap / c.pad).toBeCloseTo(
      (t.card as { gap: number }).gap / (t.card as { pad: number }).pad,
      5,
    );
    // Đã chỉnh riêng thì giữ.
    expect(resolveLook(DEFAULT_THEME, { gap: 6 }, 'quiz', 1.5).gap).toBe(6);
  });
  it('màu nhãn Auto = màu nhấn (đã tự đổi); chọn riêng thì dùng màu đó, chữ trên nhãn dễ đọc', () => {
    const c = DEFAULT_THEME.tokens.color;
    const a = resolveLook(DEFAULT_THEME, {}, 'card', 1);
    expect(a.label).toBe(a.accent);
    expect(a.onLabel).toBe(a.onAccent);
    const dark = resolveLook(DEFAULT_THEME, { fill: c.ink }, 'card', 1);
    expect(dark.label).toBe(dark.accent);
    const own = resolveLook(DEFAULT_THEME, { labelColor: 'token:color.reward' }, 'card', 1);
    expect(own.label).toBe(c.reward);
    expect(own.onLabel).toBe(c.onReward);
    const hex = resolveLook(DEFAULT_THEME, { labelColor: '#FFFFFF' }, 'quiz', 1);
    expect(contrastOf(hex.onLabel, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(
      lookVars(DEFAULT_THEME, frame, 1, { labelColor: 'token:color.reward' }, 'card').vars[
        '--lc-label'
      ],
    ).toBe(c.reward);
  });
});

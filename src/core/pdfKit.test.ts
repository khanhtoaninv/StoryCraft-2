// Hàm thuần của PDF tương tác (SPEC §11.7 "PDF"): kiểm dữ liệu, bước, trang đôi, tìm chỗ trống, hình học.
import { describe, expect, it } from 'vitest';
import {
  activePages,
  checkPdf,
  clampRect,
  emptyPdf,
  ensurePages,
  findBlanks,
  mergeSteps,
  moveStep,
  moveStepTo,
  normSteps,
  pasteAnswers,
  playEvents,
  readPdf,
  reorderByPosition,
  resizeTo,
  SIZE_H,
  sizeOf,
  snapRect,
  snapCorner,
  spreadOf,
  splitSteps,
  stepsOf,
  textBlocks,
  wordAt,
  type PdfData,
  type PdfRegion,
  type TextBit,
} from './pdfKit';

const R = (id: string, step: number, extra: Partial<PdfRegion> = {}): PdfRegion => ({
  id,
  kind: 'fill',
  x: 0.1,
  y: 0.1,
  w: 0.1,
  h: 0.02,
  step,
  text: id,
  ...extra,
});
const page = (n: number, regions: PdfRegion[] = [], skip?: boolean) => ({
  n,
  views: [],
  regions,
  media: [],
  ...(skip ? { skip } : {}),
});

describe('kiểm và chuẩn hóa dữ liệu', () => {
  it('nhận dữ liệu đúng, chuẩn hóa bước liền từ 1, kẹp tọa độ vào trang', () => {
    const r = checkPdf({
      v: 1,
      pages: [
        {
          n: 1,
          regions: [
            { id: 'a', kind: 'fill', x: 0.95, y: -1, w: 0.2, h: 0.1, step: 5, text: 'x' },
            { id: 'b', kind: 'ring', x: 0, y: 0, w: 0.1, h: 0.1, step: 9 },
          ],
        },
      ],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const [a, b] = r.value.pages[0]!.regions;
    expect([a!.step, b!.step]).toEqual([1, 2]);
    expect(a!.x + a!.w).toBeLessThanOrEqual(1);
    expect(a!.y).toBe(0);
  });
  it('từ chối dạng sai', () => {
    expect(checkPdf(null).ok).toBe(false);
    expect(checkPdf({ v: 2, pages: [] }).ok).toBe(false);
    expect(checkPdf({ v: 1, pages: [{ n: 0 }] }).ok).toBe(false);
    expect(
      checkPdf({
        v: 1,
        pages: [{ n: 1, regions: [{ id: 'a', kind: 'zzz', x: 0, y: 0, w: 1, h: 1, step: 1 }] }],
      }).ok,
    ).toBe(false);
    expect(
      checkPdf({
        v: 1,
        pages: [
          {
            n: 1,
            media: [{ id: 'm', kind: 'audio', x: 0, y: 0, w: 0.1, h: 0.1, file: { hash: 'x' } }],
          },
        ],
      }).ok,
    ).toBe(false);
  });
  it('readPdf trả dữ liệu trống khi rỗng hoặc hỏng', () => {
    expect(readPdf(null)).toEqual(emptyPdf());
    expect(readPdf('{hỏng')).toEqual(emptyPdf());
  });
  it('ensurePages thêm trang thiếu, giữ trang đã soạn và thứ tự', () => {
    const d: PdfData = { v: 1, pages: [page(2, [R('a', 1)]), page(1)] };
    const e = ensurePages(d, 3);
    expect(e.pages.map((p) => p.n)).toEqual([2, 1, 3]);
    expect(e.pages[0]!.regions).toHaveLength(1);
    expect(ensurePages(d, 1).pages.map((p) => p.n)).toEqual([1]);
  });
});

describe('bước', () => {
  it('normSteps liền từ 1; stepsOf nhóm cùng bước', () => {
    const rs = normSteps([R('a', 4), R('b', 4), R('c', 9)]);
    expect(rs.map((r) => r.step)).toEqual([1, 1, 2]);
    expect(stepsOf(page(1, rs)).map((g) => g.length)).toEqual([2, 1]);
  });
  it('gộp và tách bước, đổi chỗ bước', () => {
    const base = [R('a', 1), R('b', 2), R('c', 3)];
    const merged = mergeSteps(base, ['a', 'c']);
    expect(merged.map((r) => r.step)).toEqual([1, 2, 1]);
    const split = splitSteps(merged, ['a', 'c']);
    expect(new Set(split.map((r) => r.step)).size).toBe(3);
    expect(moveStep(base, 1, 1).map((r) => r.step)).toEqual([2, 1, 3]);
    expect(moveStep(base, 1, -1)).toBe(base);
  });
  it('sắp lại theo vị trí: trên xuống, trái sang', () => {
    const rs = reorderByPosition([
      R('d', 1, { x: 0.5, y: 0.5 }),
      R('b', 2, { x: 0.6, y: 0.1 }),
      R('a', 3, { x: 0.1, y: 0.1 }),
    ]);
    expect(rs.sort((p, q) => p.step - q.step).map((r) => r.id)).toEqual(['a', 'b', 'd']);
  });
  it('dán đáp án gán theo thứ tự bước, bỏ dòng trống', () => {
    const rs = pasteAnswers(
      [
        R('b', 2, { text: '' }),
        R('a', 1, { text: '' }),
        R('c', 3, { kind: 'ring', text: undefined }),
      ],
      ['  one ', '', 'two', 'ba'],
    );
    expect(rs.find((r) => r.id === 'a')!.text).toBe('one');
    expect(rs.find((r) => r.id === 'b')!.text).toBe('two');
    expect(rs.find((r) => r.id === 'c')!.text).toBeUndefined();
  });
  it('chuỗi sự kiện: mỗi trang có sự kiện mở trang rồi từng bước; bỏ qua trang skip', () => {
    const d: PdfData = {
      v: 1,
      pages: [page(1, [R('a', 1), R('b', 2)]), page(2, [], true), page(3)],
    };
    expect(playEvents(d)).toEqual([
      { pi: 0, step: 0 },
      { pi: 0, step: 1 },
      { pi: 0, step: 2 },
      { pi: 2, step: 0 },
    ]);
  });
});

describe('trang đôi', () => {
  const d: PdfData = { v: 1, pages: [page(1), page(2, [], true), page(3), page(4), page(5)] };
  it('ghép theo thứ tự trang có dạy, trang lẻ cuối đứng một mình', () => {
    expect(activePages(d)).toEqual([0, 2, 3, 4]);
    expect(spreadOf(d, 0)).toEqual([0, 2]);
    expect(spreadOf(d, 2)).toEqual([0, 2]);
    expect(spreadOf(d, 3)).toEqual([3, 4]);
    expect(spreadOf(d, 4)).toEqual([3, 4]);
    expect(spreadOf({ v: 1, pages: [page(1), page(2), page(3)] }, 2)).toEqual([2]);
    expect(spreadOf(d, 1)).toEqual([1]);
  });
});

describe('hình học', () => {
  it('clampRect kẹp vào trang', () => {
    const r = clampRect({ x: 0.9, y: -0.2, w: 0.5, h: 2 });
    expect(r.x + r.w).toBeLessThanOrEqual(1);
    expect(r.y).toBe(0);
    expect(r.h).toBe(1);
  });
  it('đổi cỡ S/M/L giữ tâm và nhận ra cỡ', () => {
    const r = resizeTo({ x: 0.1, y: 0.2, w: 0.1, h: 0.05 }, 'S');
    expect(r.h).toBeCloseTo(SIZE_H.S, 4);
    expect(r.y + r.h / 2).toBeCloseTo(0.225, 4);
    expect(sizeOf(SIZE_H.L)).toBe('L');
    expect(sizeOf(0.03)).toBe('M');
  });
  it('hít cạnh trong 7 px và trả đường gióng', () => {
    const others = [{ x: 0.1, y: 0.1, w: 0.2, h: 0.05 }];
    const near = snapRect({ x: 0.302, y: 0.5, w: 0.1, h: 0.02 }, others);
    expect(near.rect.x).toBeCloseTo(0.3, 5);
    expect(near.gx).toHaveLength(1);
    expect(near.gx[0]).toBeCloseTo(0.3, 5);
    const far = snapRect({ x: 0.35, y: 0.5, w: 0.1, h: 0.02 }, others);
    expect(far.rect.x).toBeCloseTo(0.35, 5);
    expect(far.gx).toEqual([]);
  });
  it('lề trong 3 % là đích hít; kéo góc hít cạnh phải / dưới', () => {
    const a = snapRect({ x: 0.032, y: 0.5, w: 0.1, h: 0.02 }, []);
    expect(a.rect.x).toBeCloseTo(0.03, 5);
    const others = [{ x: 0.5, y: 0.5, w: 0.2, h: 0.1 }];
    const c = snapCorner({ x: 0.1, y: 0.1, w: 0.402, h: 0.2 }, others);
    expect(c.w).toBeCloseTo(0.4, 5);
    expect(c.gx[0]).toBeCloseTo(0.5, 5);
    expect(c.h).toBeCloseTo(0.2, 5);
    expect(c.gy).toEqual([]);
  });
});

/** Mẩu chữ ở hệ điểm, trang 600 × 800. */
const bit = (str: string, x: number, y: number, w = str.length * 6, h = 12): TextBit => ({
  str,
  x,
  y,
  w,
  h,
});
describe('Tìm chỗ trống', () => {
  it('nhận 3 gạch dưới và bốn chấm, theo thứ tự trên xuống', () => {
    const bits = [bit('I ___ a boy', 50, 200, 66), bit('She .... home', 50, 100, 78)];
    const b = findBlanks(bits, 600, 800);
    expect(b).toHaveLength(2);
    expect(b[0]!.y).toBeLessThan(b[1]!.y);
    expect(b[0]!.h).toBeGreaterThan(0.02);
  });
  it('trang có "DAILY WORKSHEET": bỏ dòng Name / Date / Parent / Score', () => {
    const bits = [
      bit('DAILY WORKSHEET', 200, 20),
      bit('Name: ______________', 50, 60),
      bit('Date: ______________', 50, 80),
      bit('1. He ____ a car.', 50, 200),
    ];
    expect(findBlanks(bits, 600, 800)).toHaveLength(1);
    // Không có tiêu đề: giữ dòng gạch đầu tiên.
    expect(findBlanks(bits.slice(1), 600, 800)).toHaveLength(3);
  });
  it('bỏ "Score ___ / N" và chữ gạch dưới trong bài đọc', () => {
    const bits = [
      bit('Score ___ / 10', 50, 700),
      bit('the _h_o_us_e is big', 50, 300),
      bit('Fill ___ in', 50, 400),
    ];
    expect(findBlanks(bits, 600, 800)).toHaveLength(1);
  });
  it('trang không có chữ thì không có gì', () => {
    expect(findBlanks([], 600, 800)).toEqual([]);
  });
  it('wordAt và textBlocks theo tỷ lệ trang', () => {
    const bits = [
      bit('hello big world', 60, 100, 90),
      bit('second line here', 60, 114, 96),
      bit('far away', 60, 400, 48),
    ];
    expect(wordAt(bits, 100 / 600, 106 / 800, 600, 800)).not.toBeNull();
    expect(textBlocks(bits, 600, 800)).toHaveLength(2);
  });
});

describe('moveStepTo', () => {
  const R = (id: string, step: number) => ({ id, step }) as unknown as PdfRegion;
  it('kéo bước 1 xuống vị trí bước 3: 2→1, 3→2, 1→3', () => {
    const out = moveStepTo([R('a', 1), R('b', 2), R('c', 3)], 1, 3);
    expect(out.map((r) => [r.id, r.step])).toEqual([
      ['a', 3],
      ['b', 1],
      ['c', 2],
    ]);
  });
  it('kéo lên và giữ nguyên khi trùng', () => {
    const out = moveStepTo([R('a', 1), R('b', 2), R('c', 3)], 3, 1);
    expect(out.map((r) => r.step)).toEqual([2, 3, 1]);
    const same = [R('a', 1)];
    expect(moveStepTo(same, 1, 1)).toBe(same);
  });
});

describe('Tô màu: hình tròn, hình tự do', () => {
  const page = (g: Record<string, unknown>) => ({
    v: 1,
    pages: [
      {
        n: 1,
        views: [],
        media: [],
        regions: [{ id: 'p1', kind: 'paint', x: 0.1, y: 0.1, w: 0.2, h: 0.1, step: 1, ...g }],
      },
    ],
  });
  it('giữ form ellipse; form lạ bị bỏ (hình chữ nhật)', () => {
    const a = checkPdf(page({ form: 'ellipse', color: '#112233' }));
    expect(a.ok && a.value.pages[0]!.regions[0]!.form).toBe('ellipse');
    const b = checkPdf(page({ form: 'star' }));
    expect(b.ok && b.value.pages[0]!.regions[0]!.form).toBeUndefined();
  });
  it('free: giữ điểm (kẹp 0–1, làm tròn); thiếu điểm hoặc sai kiểu thì bỏ về hình chữ nhật', () => {
    const a = checkPdf(page({ form: 'free', pts: [0, 0, 1, 0, 1.5, 1, -2, 0.12345] }));
    expect(a.ok && a.value.pages[0]!.regions[0]!.pts).toEqual([0, 0, 1, 0, 1, 1, 0, 0.123]);
    const b = checkPdf(page({ form: 'free', pts: [0, 0, 1, 1] }));
    expect(b.ok && b.value.pages[0]!.regions[0]!.form).toBeUndefined();
    const c = checkPdf(page({ form: 'free', pts: [0, 0, 1, 0, 'x', 1] }));
    expect(c.ok && c.value.pages[0]!.regions[0]!.pts).toBeUndefined();
  });
});

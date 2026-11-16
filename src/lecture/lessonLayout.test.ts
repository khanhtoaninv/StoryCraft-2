import { describe, expect, it } from 'vitest';
import { clampLessonBox, inLessonSafe, lessonLayout, LESSON_MARGIN } from './lessonLayout';

const frame = { ratio: '16:9', w: 1920, h: 1080 } as const;

describe('lessonLayout (SPEC §6.11, số đo đợt D–L 2)', () => {
  it('vùng an toàn nằm trong các lề dành cho menu', () => {
    const { safe } = lessonLayout(frame);
    expect(safe).toEqual({
      x: LESSON_MARGIN.left,
      y: LESSON_MARGIN.top,
      w: 1920 - LESSON_MARGIN.left - LESSON_MARGIN.right,
      h: 1080 - LESSON_MARGIN.top - LESSON_MARGIN.bottom,
    });
  });

  it('số đo: lề 30, cột 80, hở 30; khung mặc định 140–1780 × 30–1050', () => {
    const l = lessonLayout(frame);
    expect(l.safe).toEqual({ x: 140, y: 30, w: 1640, h: 1020 });
    // Cột trái x 30–110, cột phải x 1810–1890.
    expect(l.leftX - l.btn / 2 - l.pad).toBe(30);
    expect(l.leftX + l.btn / 2 + l.pad).toBe(110);
    expect(l.rightX - l.btn / 2 - l.pad).toBe(1810);
    expect(l.rightX + l.btn / 2 + l.pad).toBe(1890);
  });

  it('cột menu nằm ngoài vùng an toàn, cách khung 30; cột trái nằm giữa chiều cao', () => {
    const l = lessonLayout(frame);
    expect(l.safe.x - (l.leftX + l.btn / 2 + l.pad)).toBe(30);
    expect(l.rightX - l.btn / 2 - l.pad - (l.safe.x + l.safe.w)).toBe(30);
    const leftH = l.btn * 2 + l.pad * 3;
    expect(l.colTop + leftH / 2).toBe(frame.h / 2);
    expect(l.colBottom).toBe(1050);
    expect(l.menuInset).toBe(20);
  });

  it('số đo nhân theo tỉ lệ khung', () => {
    const half = lessonLayout({ ratio: '16:9', w: 960, h: 540 });
    expect(half.safe.x).toBe(LESSON_MARGIN.left / 2);
    expect(half.btn).toBe(lessonLayout(frame).btn / 2);
  });

  it('khung sát mép slide được đưa vào vùng an toàn', () => {
    const b = clampLessonBox({ x: 0, y: 0, w: 1920, h: 1080 }, frame);
    expect(b).toEqual(lessonLayout(frame).safe);
    expect(inLessonSafe(b, frame)).toBe(true);
  });

  it('khung đã ở trong vùng an toàn thì giữ nguyên', () => {
    const b = { x: 300, y: 150, w: 1320, h: 780 };
    // Khung của course cũ (mặc định trước đây) vẫn hợp lệ.
    expect(clampLessonBox(b, frame)).toEqual(b);
    expect(inLessonSafe(b, frame)).toBe(true);
  });

  it('khung lệch phải / dưới được dời vào, giữ cỡ', () => {
    const b = clampLessonBox({ x: 1500, y: 900, w: 600, h: 400 }, frame);
    expect(b.w).toBe(600);
    expect(b.h).toBe(400);
    expect(b.x + b.w).toBe(1920 - LESSON_MARGIN.right);
    expect(b.y + b.h).toBe(1080 - LESSON_MARGIN.bottom);
    expect(inLessonSafe({ x: 0, y: 0, w: 1920, h: 1080 }, frame)).toBe(false);
  });
});

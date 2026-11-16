import { describe, expect, it } from 'vitest';
import { clampLessonBox, inLessonSafe, lessonLayout, LESSON_MARGIN } from './lessonLayout';

const frame = { ratio: '16:9', w: 1920, h: 1080 } as const;

describe('lessonLayout (SPEC §6.11 bản 1.9)', () => {
  it('vùng an toàn nằm trong các lề dành cho menu', () => {
    const { safe } = lessonLayout(frame);
    expect(safe).toEqual({
      x: LESSON_MARGIN.left,
      y: LESSON_MARGIN.top,
      w: 1920 - LESSON_MARGIN.left - LESSON_MARGIN.right,
      h: 1080 - LESSON_MARGIN.top,
    });
  });

  it('menu nằm ngoài vùng an toàn: cột trái, cột phải, hàng trên', () => {
    const l = lessonLayout(frame);
    expect(l.leftX + l.btn / 2).toBeLessThanOrEqual(l.safe.x);
    expect(l.rightX - l.btn / 2).toBeGreaterThanOrEqual(l.safe.x + l.safe.w);
    expect(l.topY + l.btn / 2).toBeLessThanOrEqual(l.safe.y);
    expect(l.rightX + l.btn / 2).toBeLessThanOrEqual(frame.w);
    // Hàng menu Task cao hơn đầu cột nút số.
    expect(l.topY).toBeLessThan(l.numsTop);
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
    expect(clampLessonBox(b, frame)).toEqual(b);
    expect(inLessonSafe(b, frame)).toBe(true);
  });

  it('khung lệch phải / dưới được dời vào, giữ cỡ', () => {
    const b = clampLessonBox({ x: 1500, y: 900, w: 600, h: 400 }, frame);
    expect(b.w).toBe(600);
    expect(b.h).toBe(400);
    expect(b.x + b.w).toBe(1920 - LESSON_MARGIN.right);
    expect(b.y + b.h).toBe(1080);
    expect(inLessonSafe({ x: 0, y: 0, w: 1920, h: 1080 }, frame)).toBe(false);
  });
});

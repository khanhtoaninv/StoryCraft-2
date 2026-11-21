// Mốc 10 · đợt 20–23 (0.10.22, sửa 0.10.24; docs/KE-HOACH-HEADER-CO-CHU.md): header chung, Cỡ chữ card, mật độ mặc định Gọn,
// Block có nút phóng to.
import { describe, expect, it } from 'vitest';
import { normalizeLayer } from '../app/normalizeLogic';
import { fixedText, sizedScale } from '../lecture/card/model';
import { courseAtBase } from '../lecture/LessonHeader';
import {
  LESSON_HEADER,
  lessonRootBox,
  newLayerOfKind,
  newLesson,
  newRootBlock,
  newTask,
  zoomBlocksOf,
} from './courseOps';
import type { Course, Layer, Obj, Theme } from './types';
import { autoOrder, DEFAULT_TYPE, typeOf } from './typeScale';

const frame = { ratio: '16:9', w: 1920, h: 1080 } as Course['frame'];
const theme = (type?: unknown) =>
  ({
    id: 't',
    name: 't',
    version: 1,
    tokens: { color: {}, font: {}, space: {}, radius: {}, type },
  }) as unknown as Theme;

describe('đợt 20: header chung', () => {
  it('LESSON_HEADER = (20 + 56 / 2) × 2 = 96', () => {
    expect(LESSON_HEADER).toBe(96);
  });
  it('bài học mới trong course có thang chữ mang lesson.header; course cũ không', () => {
    expect(newLesson(frame, 'B', true).lesson?.header).toBe(true);
    expect(newLesson(frame).lesson?.header).toBeUndefined();
    expect(newLayerOfKind('lesson', frame, 1, true).lesson?.header).toBe(true);
  });
  it('Block gốc bắt đầu dưới header + lề; bài học không header giữ như cũ', () => {
    const old = newLesson(frame);
    const neu = newLesson(frame, 'B', true);
    const a = lessonRootBox(old, frame);
    const b = lessonRootBox(neu, frame);
    expect(b.y - a.y).toBe(96);
    expect(b.h).toBe(a.h - 96);
    expect(b.x).toBe(a.x);
    const t = newTask(neu, frame);
    expect(t.objects[0].y).toBe(b.y);
  });
});

describe('đợt 21: Cỡ chữ của card', () => {
  const th = theme({ base: 32 });
  it('Theo slide = 1,5; A1–A4 = 1,5 × bậc / cỡ gốc; Theo khung = null', () => {
    expect(sizedScale({ textSize: 'slide' }, th)).toBe(1.5);
    expect(sizedScale({ textSize: 1 }, th)).toBe(1.5);
    expect(sizedScale({ textSize: 3 }, th)).toBe(2.25);
    expect(sizedScale({}, th)).toBeNull();
    expect(fixedText({ textSize: 'slide' })).toBe(true);
    expect(fixedText({})).toBe(false);
  });
  it('"Đưa tất cả về chuẩn" chuyển card Theo khung về Theo slide; "Giữ chỉnh tay" giữ', () => {
    const lesson = newLesson(frame, 'B', true);
    const task = newTask(lesson, frame);
    const card: Obj = {
      id: 'c1',
      type: 'contentCard',
      name: 'Card',
      x: 0,
      y: 0,
      w: 400,
      h: 300,
      parent: task.objects[0].id,
      order: 5,
      card: { form: 'info', preset: 'x', scale: 2.4 },
    };
    const keep: Layer = structuredClone({ ...task, objects: [...task.objects, card] });
    normalizeLayer(keep, { reset: false });
    expect(keep.objects.find((o) => o.id === 'c1')!.card!.textSize).toBeUndefined();
    const reset: Layer = structuredClone({ ...task, objects: [...task.objects, card] });
    normalizeLayer(reset, { reset: true });
    expect(reset.objects.find((o) => o.id === 'c1')!.card!.textSize).toBe('slide');
  });
});

describe('đợt 22: mật độ mặc định Gọn, nút Aa', () => {
  it('thang mặc định bắt đầu từ Gọn, chỉ hạ', () => {
    expect(DEFAULT_TYPE.start).toBe('compact');
    expect(autoOrder(typeOf(theme({ base: 32 }))!)).toEqual(['compact', 'tight']);
    expect(autoOrder(typeOf(theme({ base: 32, start: 'airy' }))!)).toHaveLength(4);
  });
  it('courseAtBase đổi cỡ gốc, cùng bậc thì cùng tham chiếu, course cũ giữ nguyên', () => {
    const c = { theme: theme({ base: 32 }), frame } as unknown as Course;
    const a = courseAtBase(c, 48);
    expect((a.theme.tokens.type as { base: number }).base).toBe(48);
    expect(courseAtBase(c, 48)).toBe(a);
    expect(courseAtBase(c, 32)).toBe(c);
    const old = { theme: theme(), frame } as unknown as Course;
    expect(courseAtBase(old, 48)).toBe(old);
  });
});

describe('đợt 23: Block có nút phóng to', () => {
  const blk = (id: string, parent: string, order: number, extra: Partial<Obj> = {}): Obj => ({
    ...newRootBlock({ x: 0, y: 0, w: 100, h: 100 }, id),
    name: id,
    locked: false,
    parent,
    order,
    ...extra,
  });
  it('mọi Block cấp 2 (con của Block gốc) có nút; cấp 3 trở xuống không; config.zoom = false thì bỏ', () => {
    const lesson = newLesson(frame, 'B', true);
    const task = newTask(lesson, frame);
    const root = task.objects[0].id;
    task.objects.push(
      blk('a', root, 1),
      blk('b', root, 2, { config: { zoom: false } }),
      blk('b1', 'b', 0),
      blk('c', root, 3),
    );
    expect(zoomBlocksOf(task).map((o) => o.id)).toEqual(['a', 'c']);
    expect(zoomBlocksOf(task, true).map((o) => o.id)).toEqual(['a', 'b', 'c']);
    expect(zoomBlocksOf({ ...task, kind: 'normal' })).toEqual([]);
  });
});

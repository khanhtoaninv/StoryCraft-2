// Mốc 10 đợt 6 (0.10.9): khối và bố cục khôi phục được của Task.
import { describe, expect, it } from 'vitest';
import { childrenOf, newLesson, newTask, rootBlockOf } from './courseOps';
import {
  activeLayout,
  hasBlocks,
  hiddenBlocks,
  initBlocks,
  liveBlocks,
  setImgSize,
  setTaskLayout,
  toggleCaption,
} from './taskBlocks';
import { rootPanes } from './taskLayout';
import type { Layer, Obj } from './types';

const FRAME = { ratio: '16:9', w: 1920, h: 1080 } as const;
const mk = (type: Obj['type'], name: string, parent: string, order: number): Obj => ({
  id: `o_${name}`,
  type,
  name,
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  parent,
  order,
  sizing: { w: 'fill', h: 'fill' },
  ...(type === 'text' ? { text: name } : {}),
});

/** Task "Ảnh + câu hỏi": tiêu đề, ảnh, đề, quiz; bố cục đầu Ảnh trái. */
function pictureTask(first = 'left'): Layer {
  const task = newTask(newLesson(FRAME), FRAME, 'T');
  const root = rootBlockOf(task)!;
  const [, title] = task.objects;
  const img = mk('image', 'Ảnh', root.id, 1);
  const prompt = mk('text', 'Đề', root.id, 2);
  const quiz = mk('quizCard', 'Quiz', root.id, 3);
  task.objects.push(img, prompt, quiz);
  initBlocks(
    task,
    [
      { obj: title.id, role: 'title' },
      { obj: img.id, role: 'image' },
      { obj: prompt.id, role: 'prompt' },
      { obj: quiz.id, role: 'questions' },
    ],
    first,
  );
  return task;
}
const byName = (l: Layer, n: string) => l.objects.find((o) => o.name === n)!;
const sorted = (l: Layer) => [...l.objects].sort((a, b) => a.id.localeCompare(b.id));

describe('khối và bố cục', () => {
  it('Task tự do / Task cũ không có khối: không đổi bố cục được (T9)', () => {
    const t = newTask(newLesson(FRAME), FRAME, 'T');
    expect(hasBlocks(t)).toBe(false);
    expect(setTaskLayout(t, 'top')).toBe(false);
  });

  it('Ảnh trái: hai màn, ảnh ở màn trái, chữ ở màn phải', () => {
    const t = pictureTask();
    const panes = rootPanes(t)!;
    expect(panes).toHaveLength(2);
    expect(childrenOf(t, panes[0].id).map((o) => o.name)).toEqual(['Ảnh']);
    expect(childrenOf(t, panes[1].id).map((o) => o.name)).toEqual(['Tiêu đề', 'Đề', 'Quiz']);
  });

  it('A → B → A: dữ liệu y hệt', () => {
    const t = pictureTask();
    const before = structuredClone(sorted(t));
    expect(setTaskLayout(t, 'top')).toBe(true);
    expect(rootPanes(t)).toBeNull();
    expect(setTaskLayout(t, 'left')).toBe(true);
    expect(sorted(t)).toEqual(before);
    expect(activeLayout(t)).toBe('left');
  });

  it('đổi sang bố cục thiếu chỗ: ảnh ẩn, không xóa; sửa chữ rồi quay lại: ảnh còn, chữ đã sửa', () => {
    const t = pictureTask();
    setTaskLayout(t, 'text');
    expect(byName(t, 'Ảnh').hidden).toBe(true);
    expect(hiddenBlocks(t).map((b) => b.role)).toEqual(['image']);
    byName(t, 'Đề').text = 'Đề mới';
    setTaskLayout(t, 'left');
    expect(byName(t, 'Ảnh').hidden).toBe(false);
    expect(byName(t, 'Đề').text).toBe('Đề mới');
    expect(hiddenBlocks(t)).toHaveLength(0);
  });

  it('tùy chỉnh của từng bố cục lưu riêng (cỡ ảnh)', () => {
    const t = pictureTask();
    setImgSize(t, 'L');
    expect(rootPanes(t)!.map((p) => p.sizing?.grow)).toEqual([5, 5]);
    setTaskLayout(t, 'right');
    expect(rootPanes(t)!.map((p) => p.sizing?.grow)).toEqual([6, 4]);
    setTaskLayout(t, 'left');
    expect(rootPanes(t)!.map((p) => p.sizing?.grow)).toEqual([5, 5]);
  });

  it('chú thích ảnh: thêm ngay sau ảnh; tắt thì ẩn, không xóa', () => {
    const t = pictureTask();
    const text = (): Obj => mk('text', 'x', '', 0);
    toggleCaption(t, text);
    const cap = liveBlocks(t).find((b) => b.role === 'caption')!.obj;
    expect(cap.parent).toBe(byName(t, 'Ảnh').parent);
    expect(cap.order).toBe(1);
    toggleCaption(t, text);
    expect(cap.hidden).toBe(true);
    expect(t.objects).toContain(cap);
  });

  it('Block người soạn tự thêm vào Block gốc không bị coi là màn của bố cục', () => {
    const t = pictureTask('top');
    const root = rootBlockOf(t)!;
    const mine = { ...mk('block', 'Của tôi', root.id, 9), layout: { mode: 'flex' as const } };
    t.objects.push(mine);
    setTaskLayout(t, 'left');
    setTaskLayout(t, 'top');
    expect(t.objects.some((o) => o.id === mine.id)).toBe(true);
  });
});

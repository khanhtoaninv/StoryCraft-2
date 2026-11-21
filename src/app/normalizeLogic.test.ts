// Mốc 10 đợt 18 (SPEC §8.5, §7.5): "Chuẩn hóa chữ" gán vai trò theo luật (kế hoạch Q4).
import { describe, expect, it } from 'vitest';
import { newLesson } from '../core/courseOps';
import { isTypeRole } from '../core/typeScale';
import type { Course, Layer, Obj } from '../core/types';
import { buildForm, TASK_FORMS } from './taskForms';
import { manualCount, normalizeLayer, suggestRole } from './normalizeLogic';

const frame: Course['frame'] = { ratio: '16:9', w: 1920, h: 1080 };
const lesson = newLesson(frame);
function form(id: string): Layer {
  const b = buildForm(id, lesson, frame, 'Task 1')!;
  return {
    id: 'ly',
    name: 'Task 1',
    base: false,
    kind: 'task',
    parent: lesson.id,
    objects: b.objects,
    task: b.task,
  };
}
const ob = (o: Partial<Obj>): Obj =>
  ({ x: 0, y: 0, w: 100, h: 100, rot: 0, hidden: false, locked: false, ...o }) as Obj;

describe('Chuẩn hóa chữ: luật gán vai trò', () => {
  it('20 dạng phổ thông: mọi Text có vai trò; Tiêu đề → Tiêu đề 1; Đề → Lệnh', () => {
    for (const f of TASK_FORMS) {
      const l = form(f.id);
      normalizeLayer(l, { reset: false });
      const texts = l.objects.filter((o) => o.type === 'text');
      for (const t of texts) expect(isTypeRole(t.style?.role), `${f.id} ${t.name}`).toBe(true);
      const roles = new Map((l.task?.blocks ?? []).map((b) => [b.obj, b.role]));
      for (const t of texts) {
        if (roles.get(t.id) === 'title') expect(t.style?.role, f.id).toBe('h1');
        if (roles.get(t.id) === 'prompt') expect(t.style?.role, f.id).toBe('cmd');
        // Bậc S–XL cũ bỏ đi.
        expect(typeof t.style?.size, `${f.id} ${t.name}`).not.toBe('string');
      }
    }
  });

  it('layer thường: Text đầu Block gốc → Tiêu đề lớn; nghiêng ngay dưới tiêu đề → Lệnh; đậm ngắn đầu Block con → Tiêu đề 3; S ngắn → Phụ', () => {
    const l: Layer = {
      id: 'L',
      name: 'L',
      base: false,
      kind: 'normal',
      objects: [
        ob({ id: 'r', type: 'block', parent: null }),
        ob({ id: 't', type: 'text', parent: 'r', text: 'Bài 1' }),
        ob({ id: 'c', type: 'text', parent: 'r', text: 'Đọc kỹ', style: { italic: true } }),
        ob({ id: 'b', type: 'block', parent: 'r' }),
        ob({ id: 'h', type: 'text', parent: 'b', text: 'Ý chính', style: { bold: true } }),
        ob({
          id: 'p',
          type: 'text',
          parent: 'b',
          text: 'Một đoạn văn dài hơn mười hai chữ để thành chữ thân của trang này nhé bạn',
        }),
        ob({ id: 's', type: 'text', parent: 'b', text: 'Nguồn: sách', style: { size: 'S' } }),
      ],
    };
    const role = (id: string) =>
      suggestRole(
        l,
        l.objects.find((o) => o.id === id)!,
      );
    expect(role('t')).toBe('lg');
    expect(role('c')).toBe('cmd');
    expect(role('h')).toBe('h3');
    expect(role('p')).toBe('body');
    expect(role('s')).toBe('aux');
  });

  it('giữ chỉnh tay: cỡ số riêng giữ, vai trò đã có giữ; đưa tất cả về chuẩn: bỏ cỡ riêng, gán lại', () => {
    const mk = (): Layer => ({
      id: 'L',
      name: 'L',
      base: false,
      kind: 'task',
      parent: 'x',
      objects: [
        ob({ id: 'r', type: 'block', parent: null }),
        ob({ id: 't', type: 'text', parent: 'r', text: 'Tên', style: { role: 'aux' } }),
        ob({ id: 'p', type: 'text', parent: 'r', text: 'Thân', style: { size: 41 } }),
        ob({ id: 'n', type: 'button', parent: 'r', text: 'Nộp', style: { size: 30 } }),
      ],
    });
    const keep = mk();
    expect(manualCount(keep)).toBe(2);
    normalizeLayer(keep, { reset: false });
    expect(keep.objects[1].style?.role).toBe('aux');
    expect(keep.objects[2].style).toMatchObject({ size: 41, role: 'body' });
    expect(keep.objects[3].style?.size).toBe(30);
    const all = mk();
    normalizeLayer(all, { reset: true });
    expect(all.objects[1].style?.role).toBe('h1');
    expect(all.objects[2].style?.size).toBeUndefined();
    expect(all.objects[3].style?.size).toBeUndefined();
    // Chạy lại không đổi gì.
    expect(normalizeLayer(all, { reset: false })).toBe(0);
  });

  it('trang tự do (ít chữ) không đổi', () => {
    const l: Layer = {
      id: 'L',
      name: 'L',
      base: true,
      kind: 'normal',
      objects: [ob({ id: 't', type: 'text', text: 'Xin chào', style: { size: 'XL' } })],
    };
    expect(normalizeLayer(l, { reset: true })).toBe(0);
    expect(l.objects[0].style).toEqual({ size: 'XL' });
  });
});

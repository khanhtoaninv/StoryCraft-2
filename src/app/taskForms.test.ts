// Mốc 10 đợt 7 (0.10.10): 20 dạng Task phổ thông. Mỗi dạng dựng được, có khối, ô thay đọc / ghi được, chấm
// đúng đáp án mẫu và sai câu trả lời khác.
import { describe, expect, it } from 'vitest';
import { newLesson } from '../core/courseOps';
import { hasBlocks, layoutsFor, liveBlocks, setTaskLayout } from '../core/taskBlocks';
import { readSlot, writeSlot } from '../core/templateSlots';
import type { Course, Layer, Obj } from '../core/types';
import { correctResp, grade, quizDataOf } from '../lecture/card/quiz';
import { buildForm, TASK_FORMS } from './taskForms';

const frame: Course['frame'] = { ratio: '16:9', w: 1920, h: 1080 };
const lesson = newLesson(frame);
function built(id: string) {
  const b = buildForm(id, lesson, frame, 'Task 1')!;
  const layer: Layer = {
    id: 'ly',
    name: 'Task 1',
    base: false,
    kind: 'task',
    parent: lesson.id,
    objects: b.objects,
    task: b.task,
  };
  return { layer, slots: b.slots };
}
const layerOf = (id: string): Layer => built(id).layer;
const graders = (objs: Obj[]) => objs.filter((o) => o.type === 'quizCard' || o.type === 'freequiz');

describe('20 dạng Task phổ thông', () => {
  it('đủ 20 dạng, số 1–20, id không trùng', () => {
    expect(TASK_FORMS.map((f) => f.n)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(new Set(TASK_FORMS.map((f) => f.id)).size).toBe(20);
    for (const f of TASK_FORMS) {
      expect(f.tags.length, f.id).toBeGreaterThan(0);
      expect(f.signature.marks.length, f.id).toBeGreaterThan(0);
    }
  });

  for (const f of TASK_FORMS)
    it(`${f.n}. ${f.label}: khối, bố cục, ô thay, chấm`, () => {
      const { layer, slots } = built(f.id);
      // Khối trỏ tới đối tượng thật; bố cục đầu đúng; đổi được sang mọi bố cục dùng được rồi quay lại.
      expect(hasBlocks(layer)).toBe(true);
      expect(liveBlocks(layer)).toHaveLength(layer.task!.blocks!.length);
      expect(layer.task!.layout!.active).toBe(f.layout);
      for (const l of layoutsFor(layer)) setTaskLayout(layer, l.id);
      setTaskLayout(layer, f.layout);
      // Ô thay: có Tiêu đề, Đề; ô chữ đọc ra nội dung mẫu, ghi lại y nguyên không đổi gì.
      // (Dạng có ảnh ở bố cục đầu hỏi ảnh ngay sau Tiêu đề, nên Đề có thể đứng thứ ba.)
      const labels = slots.map((s) => s.label);
      expect(labels[0]).toBe('Tiêu đề');
      expect(labels).toContain('Đề');
      for (const s of slots) {
        if (s.kind === 'image' || s.kind === 'audio') continue;
        const v = readSlot(layer.objects, s);
        expect(v, `${f.id} · ${s.label}`).not.toBe('');
        expect(writeSlot(layer.objects, s, v)).toBe(true);
        expect(readSlot(layer.objects, s)).toBe(v);
      }
      // Chấm: đáp án mẫu đúng; trả lời rỗng sai (trừ dạng Nói / Viết không có chấm).
      const qs = graders(layer.objects).flatMap(
        (o) => quizDataOf(o, layer.objects)?.questions ?? [],
      );
      if (f.id === 'speaking' || f.id === 'writing') {
        expect(qs).toHaveLength(0);
        return;
      }
      expect(qs.length, f.id).toBeGreaterThan(0);
      for (const q of qs) {
        expect(grade(q, correctResp(q)), `${f.id} · ${q.id}`).toBe(true);
        expect(grade(q, []), `${f.id} · ${q.id} rỗng`).toBe(false);
      }
    });

  it('điền nội dung mới vào "Các câu hỏi": số câu theo nội dung, chấm theo đáp án mới', () => {
    const { layer, slots } = built('choice-one');
    const s = slots.find((x) => x.label === 'Các câu hỏi')!;
    const quiz = layer.objects.find((o) => o.type === 'quizCard')!;
    writeSlot(layer.objects, s, 'Pick b.\na\n*b\n\nPick c.\na\nb\n*c\n\nPick a.\n*a\nb');
    const qs = quizDataOf(quiz)!.questions;
    expect(qs).toHaveLength(3);
    expect(grade(qs[1], [qs[1].options![2].id])).toBe(true);
    expect(grade(qs[1], [qs[1].options![0].id])).toBe(false);
  });

  it('dạng 9, 12: ô trống kiểu chọn / sửa lỗi; dạng 18 không bỏ qua dấu câu', () => {
    const kinds = (id: string) =>
      quizDataOf(layerOf(id).objects.find((o) => o.type === 'quizCard')!)!.questions.map(
        (q) => q.blankKind,
      );
    expect(kinds('circle-word')).toEqual(['choose', 'choose', 'choose']);
    expect(kinds('find-fix')).toEqual(['fix', 'fix', 'fix']);
    const dict = quizDataOf(layerOf('dictation').objects.find((o) => o.type === 'quizCard')!)!;
    expect(grade(dict.questions[0], ['i have a red bike.'])).toBe(true);
    expect(grade(dict.questions[0], ['I have a red bike'])).toBe(false);
  });

  it('dạng 15 sắp theo dòng; dạng 19 có đồng hồ 60 giây', () => {
    const l15 = layerOf('order-sentences');
    const fq = l15.objects.find((o) => o.type === 'freequiz')!;
    const [q] = quizDataOf(fq, l15.objects)!.questions;
    expect(q.unit).toBe('line');
    expect(q.options!.map((o) => o.text)).toEqual([
      'Tom woke up late.',
      'He ran to the bus stop.',
      'The bus had already left.',
      'So he walked to school.',
    ]);
    // Đồng hồ Task đã bỏ (0.10.12): dạng 19 không còn đồng hồ.
    expect(layerOf('speaking').task!.timer).toBeUndefined();
  });
});

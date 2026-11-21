// Mốc 10 đợt 13 (SPEC §12.3): thẻ "Nội dung" sửa JSON của Task; JSON sai / cấu trúc sai / tài nguyên không có
// thì báo dòng / khóa và không áp dụng.
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME } from '../lecture/theme';
import { makeObject, newCourse, newLesson, newTask, rootBlockOf } from './courseOps';
import { checkTaskCode, taskCodeText } from './taskCode';

function setup() {
  const course = newCourse('x', '16:9', DEFAULT_THEME);
  const slide = course.scenes[0].slides[0];
  const lesson = newLesson(course.frame);
  const task = newTask(lesson, course.frame, 'Elephants');
  task.objects.push({ ...makeObject('text', course.frame), parent: rootBlockOf(task)!.id });
  slide.layers.push(lesson, task);
  return { course, slideId: slide.id, task };
}

describe('sửa Task bằng code: Nội dung', () => {
  it('code của Task đọc lại được và áp dụng không lỗi', () => {
    const s = setup();
    const text = taskCodeText(s.task);
    const r = checkTaskCode(s.course, s.slideId, s.task.id, text.replace('"Elephants"', '"Voi"'));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.code.name).toBe('Voi');
  });
  it('JSON sai: báo dòng, không áp dụng', () => {
    const s = setup();
    const text = taskCodeText(s.task).replace('"name": "Elephants",', '"name": "Elephants",,');
    const r = checkTaskCode(s.course, s.slideId, s.task.id, text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[0]).toMatch(/^Dòng 2: JSON không hợp lệ/);
  });
  it('cấu trúc sai: báo khóa sai trong code', () => {
    const s = setup();
    const code = JSON.parse(taskCodeText(s.task));
    code.objects[1].w = 'rộng';
    const r = checkTaskCode(s.course, s.slideId, s.task.id, JSON.stringify(code));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toContain('objects[1].w');
  });
  it('khóa không cho sửa, mất Block gốc, tài nguyên không có: báo lỗi', () => {
    const s = setup();
    const code = JSON.parse(taskCodeText(s.task));
    expect(
      checkTaskCode(s.course, s.slideId, s.task.id, JSON.stringify({ ...code, id: 'x' })).ok,
    ).toBe(false);
    const noRoot = { ...code, objects: code.objects.slice(1) };
    const r = checkTaskCode(s.course, s.slideId, s.task.id, JSON.stringify(noRoot));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toContain('Block gốc');
    code.objects[1].text = 'asset:a_khong_co';
    const a = checkTaskCode(s.course, s.slideId, s.task.id, JSON.stringify(code));
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.errors[0]).toContain('a_khong_co');
  });
});

// Mốc 10 đợt 11: xuất / nhập Task (.task.json), Mẫu của tôi (.mau.json), mẫu Layer Bài học (kế hoạch mục 4.4,
// 10 đợt 11; SPEC §11.2). Kiểm chính: xuất → nhập bài khác thì id mới, ảnh / âm đủ, trigger chạy, liên kết vai
// trò còn.
import { describe, expect, it } from 'vitest';
import { DEFAULT_THEME } from '../lecture/theme';
import { makeObject, newCourse, newLesson, newTask, rootBlockOf } from './courseOps';
import { linkRole, withEvidence, withRole } from './sharedTask';
import {
  exportTaskFile,
  exportTemplatesFile,
  lessonTemplateOf,
  lessonTemplatePack,
  lessonTemplateTasks,
  placePack,
  readTaskFile,
  readTemplatesFile,
} from './taskPack';
import type { Course, Layer, Obj, Slide } from './types';
import { validateCourse } from './validate';

const PNG = 'data:image/png;base64,eDE=';

/** Course có một bài học: Task chung "Bài đọc" (vai trò reading) và Task "Câu hỏi" trỏ theo vai trò. */
function sample(): {
  course: Course;
  slide: Slide;
  lesson: Layer;
  shared: Layer;
  task: Layer;
  text: Obj;
} {
  const course = newCourse('nguồn', '16:9', DEFAULT_THEME);
  const slide = course.scenes[0].slides[0];
  const lesson = newLesson(course.frame);
  const shared = newTask(lesson, course.frame, 'Bài đọc');
  shared.task = { ...shared.task, shared: { mode: 'pin', role: 'reading' } };
  const text = {
    ...makeObject('text', course.frame),
    parent: rootBlockOf(shared)!.id,
    text: 'One. Two.',
  };
  shared.objects.push(text);
  const task = newTask(lesson, course.frame, 'Câu hỏi');
  const img = makeObject('image', course.frame);
  img.parent = rootBlockOf(task)!.id;
  img.img = { ratio: '4:3', items: [{ src: 'asset:a_anh' }] };
  const btn = { ...makeObject('button', course.frame), parent: rootBlockOf(task)!.id };
  task.objects.push(img, btn);
  task.task = {
    ...task.task,
    links: withEvidence(withRole(undefined, 'reading'), img.id, [`${text.id}#1`]),
  };
  const sub: Layer = {
    id: 'ly_sub',
    name: 'Gợi ý',
    base: false,
    kind: 'normal',
    owner: btn.id,
    objects: [],
  };
  slide.layers.push(lesson, shared, task, sub);
  slide.triggers.push(
    { id: 't_mo', event: 'click', source: btn.id, action: 'showLayer', target: sub.id },
    { id: 't_ra', event: 'click', source: btn.id, action: 'goSlide', target: 'sl_khac' },
  );
  course.library.a_anh = { name: 'anh.png', type: 'image', src: PNG };
  return { course, slide, lesson, shared, task, text };
}

/** Course đích: một bài học trống, thư viện có sẵn đúng ảnh đó dưới id khác. */
function target(withShared = false) {
  const course = newCourse('đích', '4:3', DEFAULT_THEME);
  const slide = course.scenes[0].slides[0];
  const lesson = newLesson(course.frame);
  slide.layers.push(lesson);
  if (withShared) {
    const s = newTask(lesson, course.frame, 'Bài đọc cũ');
    s.task = { ...s.task, shared: { mode: 'float', role: 'reading' } };
    slide.layers.push(s);
  }
  course.library.a_trung = { name: 'khac-ten.png', type: 'image', src: PNG };
  return { course, slide, lesson };
}

/** Đặt kết quả nhập vào slide đích rồi kiểm cả course. */
function apply(dst: ReturnType<typeof target>, res: ReturnType<typeof placePack>) {
  Object.assign(dst.course.library, res.assets);
  dst.slide.layers.push(...res.layers);
  dst.slide.triggers.push(...res.triggers);
  return validateCourse(dst.course);
}

describe('xuất / nhập Task (.task.json)', () => {
  it('xuất kèm Task chung theo vai trò, layer phụ, trigger trong gói, tài nguyên dùng tới', () => {
    const s = sample();
    const f = exportTaskFile(s.course, s.slide, s.task.id)!;
    expect(f.storycraft).toBe('task');
    expect(f.formatVersion).toBe(13);
    expect(f.layers.map((l) => l.name)).toEqual(['Bài đọc', 'Câu hỏi', 'Gợi ý']);
    // Trigger trỏ ra ngoài gói (slide khác) bị bỏ, tránh trigger treo.
    expect(f.triggers.map((t) => t.id)).toEqual(['t_mo']);
    expect(Object.keys(f.assets)).toEqual(['a_anh']);
    expect(f.assets.a_anh.hash).toBeTruthy();
  });

  it('nhập sang bài khác: id mới, ảnh đủ (gộp với ảnh trùng), trigger chạy, liên kết vai trò còn', () => {
    const s = sample();
    const text = JSON.stringify(exportTaskFile(s.course, s.slide, s.task.id));
    const dst = target();
    const r = readTaskFile(text, dst.course);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const res = placePack(dst.slide, dst.lesson.id, r.value, dst.course.library, r.value.assets);
    const oldIds = new Set(s.slide.layers.flatMap((l) => [l.id, ...l.objects.map((o) => o.id)]));
    for (const l of res.layers) {
      expect(oldIds.has(l.id)).toBe(false);
      for (const o of l.objects) expect(oldIds.has(o.id)).toBe(false);
    }
    expect(res.taskIds).toHaveLength(2);
    const [sh, q, sub] = res.layers;
    expect(sh.parent).toBe(dst.lesson.id);
    expect(q.parent).toBe(dst.lesson.id);
    // Ảnh trùng nội dung với ảnh đang có: dùng lại, không thêm bản mới.
    expect(res.assets).toEqual({});
    const img = q.objects.find((o) => o.type === 'image')!;
    expect(img.img?.items?.[0].src).toBe('asset:a_trung');
    // Layer phụ trỏ đúng nút mới; trigger trỏ nút mới → layer phụ mới.
    const btn = q.objects.find((o) => o.type === 'button')!;
    expect(sub.owner).toBe(btn.id);
    expect(res.triggers).toHaveLength(1);
    expect(res.triggers[0].source).toBe(btn.id);
    expect(res.triggers[0].target).toBe(sub.id);
    // Liên kết vai trò còn; bằng chứng trỏ đúng Text mới của Task chung mới.
    expect(linkRole(q)).toBe('reading');
    const ev = q.task!.links!.find((l) => !l.q.startsWith('@'))!;
    expect(ev.q).toBe(img.id);
    expect(ev.target).toEqual([`${sh.objects.find((o) => o.text === 'One. Two.')!.id}#1`]);
    const v = apply(dst, res);
    expect(v.ok ? [] : v.errors).toEqual([]);
  });

  it('bài đích đã có Task chung cùng vai trò: dùng Task chung đang có, bỏ bằng chứng trỏ vào bản xuất', () => {
    const s = sample();
    const dst = target(true);
    const f = exportTaskFile(s.course, s.slide, s.task.id)!;
    const res = placePack(dst.slide, dst.lesson.id, f, dst.course.library, f.assets);
    expect(res.reused).toEqual(['Bài đọc']);
    expect(res.layers.map((l) => l.name)).toEqual(['Câu hỏi', 'Gợi ý']);
    const q = res.layers[0];
    expect(linkRole(q)).toBe('reading');
    expect(q.task!.links!.filter((l) => !l.q.startsWith('@'))).toEqual([]);
    const v = apply(dst, res);
    expect(v.ok ? [] : v.errors).toEqual([]);
  });

  it('bài đích đủ 4 Task chung: Task chung nhập thành Task thường', () => {
    const s = sample();
    const dst = target();
    for (const role of ['listening', 'dialogue', 'picture', 'grammar']) {
      const t = newTask(dst.lesson, dst.course.frame, role);
      t.task = { shared: { mode: 'float', role } };
      dst.slide.layers.push(t);
    }
    const f = exportTaskFile(s.course, s.slide, s.task.id)!;
    const res = placePack(dst.slide, dst.lesson.id, f, dst.course.library, f.assets);
    expect(res.demoted).toEqual(['Bài đọc']);
    expect(res.layers[0].task?.shared).toBeUndefined();
  });

  it('nhập 2 lần cùng tệp: hai bản có id khác nhau, course vẫn hợp lệ', () => {
    const s = sample();
    const dst = target();
    const f = exportTaskFile(s.course, s.slide, s.task.id)!;
    const a = placePack(dst.slide, dst.lesson.id, f, dst.course.library, f.assets);
    expect(apply(dst, a).ok).toBe(true);
    const b = placePack(dst.slide, dst.lesson.id, f, dst.course.library, f.assets);
    // Lần hai: vai trò reading đã có (bản nhập lần một) nên dùng lại Task chung đó.
    expect(b.reused).toEqual(['Bài đọc']);
    const v = apply(dst, b);
    expect(v.ok ? [] : v.errors).toEqual([]);
  });

  it('tệp sai: không phải JSON / không phải tệp Task / sai formatVersion / sai cấu trúc', () => {
    const host = target().course;
    expect(readTaskFile('{', host).ok).toBe(false);
    expect(readTaskFile('{"storycraft":"templates"}', host).ok).toBe(false);
    const s = sample();
    const f = exportTaskFile(s.course, s.slide, s.task.id)!;
    const v9 = readTaskFile(JSON.stringify({ ...f, formatVersion: 9 }), host);
    expect(v9.ok).toBe(false);
    if (!v9.ok) expect(v9.errors[0]).toContain('formatVersion');
    const broken = structuredClone(f);
    broken.layers[1].objects = broken.layers[1].objects.filter((o) => o.parent);
    const r = readTaskFile(JSON.stringify(broken), host);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.join(' ')).toContain('Block gốc');
  });
});

describe('mẫu Layer Bài học', () => {
  it('lưu cả bài học; chèn chỉ Task đã tích, Task bỏ tích không chèn', () => {
    const s = sample();
    const tpl = lessonTemplateOf(s.slide, s.lesson.id, 'Reading')!;
    expect(tpl.kind).toBe('lesson');
    expect(lessonTemplateTasks(tpl).map((t) => t.name)).toEqual(['Bài đọc', 'Câu hỏi']);
    // Mẫu bài học hợp lệ khi nằm trong course (schema của Template).
    const c = structuredClone(s.course);
    c.templates = [tpl];
    expect(validateCourse(c).ok).toBe(true);
    const only = lessonTemplatePack(tpl, [lessonTemplateTasks(tpl)[1].id]);
    expect(only.layers.map((l) => l.name)).toEqual(['Câu hỏi', 'Gợi ý']);
    expect(only.triggers).toHaveLength(1);
    const dst = target(true);
    const res = placePack(dst.slide, dst.lesson.id, only, dst.course.library, s.course.library);
    expect(res.taskIds).toHaveLength(1);
    const v = apply(dst, res);
    expect(v.ok ? [] : v.errors).toEqual([]);
  });
});

describe('xuất / nhập Mẫu của tôi (.mau.json)', () => {
  it('mẫu mang tài nguyên theo; nhập kiểm cấu trúc, đổi id', () => {
    const s = sample();
    const tpl = lessonTemplateOf(s.slide, s.lesson.id, 'Reading')!;
    const f = exportTemplatesFile([tpl], s.course.library);
    expect(f.templates[0].assets?.a_anh).toBeTruthy();
    const r = readTemplatesFile(JSON.stringify(f), target().course);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value[0].id).not.toBe(tpl.id);
      expect(r.value[0].name).toBe('Reading');
    }
    const bad = readTemplatesFile(
      JSON.stringify({ ...f, templates: [{ id: 'x', name: 'x', kind: 'lạ' }] }),
      target().course,
    );
    expect(bad.ok).toBe(false);
  });
});

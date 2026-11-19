// Mốc 7 · đợt 7.1: nền dữ liệu của Layer Bài học và Task (kiến trúc H, SPEC §6).
import { describe, expect, it } from 'vitest';
import schema from '../../docs/schema/course.schema.json';
import sampleV3 from '../../docs/vi-du/course-mau-ban-3.json';
import sample from '../../docs/vi-du/course-mau.json';
import demo from '../../docs/vi-du/course-thu-nghiem.json';
import { DEFAULT_THEME } from '../lecture/theme';
import {
  adoptStrays,
  boxOf,
  cloneLayerTree,
  cloneSlide,
  defaultLessonBox,
  deleteLayerImpact,
  insertLayerCopy,
  layerTree,
  lessonOf,
  moveLayerIn,
  newCourse,
  newLayer,
  newLayerOfKind,
  newLesson,
  newTask,
  planLayerCopy,
  removeLayerTree,
  rootBlockOf,
  syncTaskRoots,
  taskRootBox,
  tasksOf,
} from './courseOps';
import { exportCourseJson, importCourseJson } from './io';
import {
  hasCloseButton,
  kindRoom,
  LAYER_KIND_IDS,
  LAYER_KINDS,
  layerKind,
  layerProp,
  layerRevisit,
} from './layerKinds';
import { migrateCourse, noteBodyToDoc } from './migrate';
import { MemoryStorage } from './storage';
import { EditorStore } from './store';
import { FORMAT_VERSION, type Course, type Layer, type Obj, type Slide } from './types';
import { invariantErrors, validateCourse } from './validate';

const course = () => structuredClone(sample) as unknown as Course;
const v3 = () => structuredClone(sampleV3) as unknown as Record<string, unknown>;
/** Slide bài 1 của course mẫu: nền, bài học, 4 Task, 2 layer phụ của Task. */
const lesson1 = (c: Course = course()): Slide => c.scenes[0].slides[0];
const ids = (list: { id: string }[]) => list.map((x) => x.id);
const layerById = (slide: Slide, id: string): Layer => slide.layers.find((l) => l.id === id)!;
const obj = (id: string, extra: Partial<Obj> = {}): Obj => ({
  id,
  type: 'text',
  name: id,
  x: 0,
  y: 0,
  w: 100,
  h: 50,
  text: id,
  ...extra,
});
function opened(c: Course = course()) {
  const store = new EditorStore(new MemoryStorage());
  store.open(c);
  return store;
}
/** Kỳ vọng course sai luật: cả hàm kiểm bất biến lẫn `validateCourse` đều báo. */
function expectBroken(c: Course, text: string) {
  expect(invariantErrors(c).join('\n')).toContain(text);
  expect(validateCourse(c).ok).toBe(false);
}

describe('sổ đăng ký kiểu layer (SPEC §6.2)', () => {
  it('mọi kiểu layer của schema đều có trong sổ, và ngược lại', () => {
    const inSchema = schema.$defs.layer.properties.kind.enum;
    expect([...LAYER_KIND_IDS].sort()).toEqual([...inSchema].sort());
  });
  it('Task: mở kiểu slot, cha là bài học, không có thuộc tính và khung riêng, mặc định Đặt lại', () => {
    expect(LAYER_KINDS.task).toMatchObject({
      open: 'slot',
      parent: 'lesson',
      max: null,
      props: [],
      box: 'parent',
      revisit: 'reset',
      menu: false,
    });
  });
  it('Bài học: chồng lên, tối đa 1 mỗi slide, khung nội dung riêng, nút ✕ luôn có', () => {
    expect(LAYER_KINDS.lesson).toMatchObject({
      open: 'stack',
      parent: null,
      max: 1,
      box: 'frame',
      closeAlways: true,
    });
    expect(LAYER_KINDS.lesson.props).not.toContain('closeButton');
  });
  it('các kiểu đã có giữ luật cũ: chồng lên, không giới hạn, đủ 4 thuộc tính, mặc định Giữ nguyên', () => {
    for (const k of ['normal', 'audio', 'video', 'gallery', 'link'] as const) {
      expect(LAYER_KINDS[k]).toMatchObject({ open: 'stack', parent: null, max: null });
      expect(LAYER_KINDS[k].props).toHaveLength(4);
      expect(LAYER_KINDS[k].revisit).toBe('keep');
      expect(LAYER_KINDS[k].box).toBe(k === 'normal' ? 'clip' : 'media');
    }
    expect(layerKind('kieu-la').label).toBe('Thường');
  });
  it('"Khi mở lại": lấy giá trị đã đặt, chưa đặt thì theo mặc định của kiểu', () => {
    const c = newCourse('x', '16:9', DEFAULT_THEME);
    const lesson = newLesson(c.frame);
    const task = newTask(lesson, c.frame);
    expect(layerRevisit(task)).toBe('reset');
    expect(layerRevisit({ ...task, media: { onRevisit: 'keep' } })).toBe('keep');
    expect(layerRevisit({ ...task, media: null })).toBe('reset');
    expect(layerRevisit(newLayer(false))).toBe('keep');
    expect(layerRevisit({ ...newLayer(false), media: { onRevisit: 'reset' } })).toBe('reset');
  });
  it('nút ✕ và thuộc tính đọc theo kiểu', () => {
    const c = newCourse('x', '16:9', DEFAULT_THEME);
    const lesson = newLesson(c.frame);
    const task = newTask(lesson, c.frame);
    expect(lesson.props?.closeButton).toBeUndefined();
    expect(hasCloseButton(lesson)).toBe(true);
    expect(hasCloseButton(task)).toBe(false);
    expect(hasCloseButton(newLayer(true))).toBe(false);
    expect(hasCloseButton(newLayer(false))).toBe(true);
    const off = newLayer(false);
    off.props = { ...off.props, closeButton: false };
    expect(hasCloseButton(off)).toBe(false);
    // Kiểu không dùng thuộc tính thì thuộc tính luôn tắt, dù dữ liệu có ghi.
    expect(layerProp({ ...task, props: { hideOthers: true } }, 'hideOthers')).toBe(false);
    expect(layerProp({ ...newLayer(false), props: { hideOthers: true } }, 'hideOthers')).toBe(true);
  });
  it('giới hạn số layer mỗi kiểu trên slide', () => {
    const sl = lesson1();
    expect(kindRoom(sl.layers, 'lesson')).toBe(0);
    expect(kindRoom(sl.layers, 'normal')).toBe(Infinity);
    expect(kindRoom(course().scenes[0].slides[1].layers, 'lesson')).toBe(1);
  });
});

describe('course bản 4 (SPEC §6.3)', () => {
  it('course mẫu và course thử nghiệm ở bản 4, hợp lệ, không vi phạm bất biến', () => {
    for (const c of [course(), structuredClone(demo) as unknown as Course]) {
      expect(c.formatVersion).toBe(FORMAT_VERSION);
      expect(FORMAT_VERSION).toBe(10);
      expect(validateCourse(c)).toMatchObject({ ok: true });
      expect(invariantErrors(c)).toEqual([]);
    }
  });
  it('course mẫu có 2 bài học (2 slide), mỗi bài từ 3 Task; thứ tự Task theo slide.layers', () => {
    const c = course();
    const withLesson = c.scenes.flatMap((s) => s.slides).filter((sl) => lessonOf(sl));
    expect(withLesson).toHaveLength(2);
    for (const sl of withLesson) {
      const lesson = lessonOf(sl)!;
      expect(tasksOf(sl, lesson.id).length).toBeGreaterThanOrEqual(3);
      expect(lesson.objects).toEqual([]);
    }
    const sl = lesson1(c);
    expect(lessonOf(sl)!.id).toBe('ly_lesson');
    expect(ids(tasksOf(sl, 'ly_lesson'))).toEqual(['tk1', 'tk2', 'tk3', 'tk4']);
    expect(lessonOf(sl, layerById(sl, 'tk3'))!.id).toBe('ly_lesson');
    expect(lessonOf(sl, layerById(sl, 'ly_quiz'))).toBeNull();
  });
  it('mọi Task của course mẫu: Block gốc khóa, phủ đúng khung bài học; không có box, props', () => {
    const c = course();
    for (const sl of c.scenes.flatMap((s) => s.slides)) {
      const lesson = lessonOf(sl);
      if (!lesson) continue;
      for (const t of tasksOf(sl, lesson.id)) {
        const root = rootBlockOf(t)!;
        expect(root.locked).toBe(true);
        // Bản 7: Block gốc cách 4 cạnh khung bài học một lề (`taskRootBox`).
        expect({ x: root.x, y: root.y, w: root.w, h: root.h }).toEqual(
          taskRootBox(lesson.box!, c.frame),
        );
        expect(boxOf(sl, t, c.frame)).toEqual(lesson.box);
        expect(t.box ?? null).toBeNull();
        expect(t.props).toBeUndefined();
        expect(t.objects.filter((o) => !o.parent)).toEqual([root]);
      }
    }
  });
  it('course mẫu có đủ dữ liệu nghiệm thu: Task tự do, layer phụ tự dựng, Video, Note, audio có Script', () => {
    const c = course();
    const sl = lesson1(c);
    const all = sl.layers.flatMap((l) => l.objects);
    expect(tasksOf(sl, 'ly_lesson').some((t) => t.objects.some((o) => o.free))).toBe(true);
    expect(all.some((o) => o.type === 'video' && !!o.config?.src)).toBe(true);
    expect(all.some((o) => o.type === 'icon' && !!o.config?.note)).toBe(true);
    const audio = all.find((o) => o.type === 'audio')!;
    const asset = c.library[String(audio.config?.src).replace('asset:', '')];
    expect(asset.script?.lines.length).toBeGreaterThan(0);
    // Layer phụ tự dựng: layer thường có `owner` là đối tượng nằm trong một Task, không có khung riêng.
    const hint = layerById(sl, 'ly_hint');
    expect(layerById(sl, 'tk1').objects.some((o) => o.id === hint.owner)).toBe(true);
    expect(hint.box ?? null).toBeNull();
    // Trigger từ layer nền mở thẳng Task 3; Task `keep` ở bài 2.
    expect(sl.triggers.some((t) => t.action === 'openTask' && t.target === 'tk3')).toBe(true);
    const sl3 = c.scenes[0].slides[2];
    expect(tasksOf(sl3, lessonOf(sl3)!.id).map(layerRevisit)).toEqual(['reset', 'keep', 'reset']);
  });
  it('bài học và Task mới dựng hợp lệ; Task tự do có Block gốc kèm Text tiêu đề', () => {
    const c = newCourse('x', '4:3', DEFAULT_THEME);
    const sl = c.scenes[0].slides[0];
    const lesson = newLesson(c.frame, 'Bài 1');
    const t1 = newTask(lesson, c.frame);
    const t2 = newTask(lesson, c.frame, 'Task 2');
    sl.layers.push(lesson, t1, t2);
    expect(validateCourse(c)).toMatchObject({ ok: true });
    expect(lesson.box).toEqual(defaultLessonBox(c.frame));
    expect(lesson.lesson).toEqual({ title: 'Bài 1' });
    expect(t1).toMatchObject({ kind: 'task', parent: lesson.id, media: { onRevisit: 'reset' } });
    expect(t1.task).toEqual({ showAnswer: false, look: { bg: null, border: null }, hidden: false });
    const root = rootBlockOf(t1)!;
    // Block gốc nằm trong khung bài học, cách 4 cạnh một lề 20 (đồng bộ 10).
    expect(root).toMatchObject({
      type: 'block',
      locked: true,
      ...taskRootBox(lesson.box!, c.frame),
    });
    expect(taskRootBox({ x: 140, y: 30, w: 1640, h: 1020 }, c.frame)).toEqual({
      x: 160,
      y: 50,
      w: 1600,
      h: 980,
    });
    expect(t1.objects).toHaveLength(2);
    expect(t1.objects[1]).toMatchObject({ type: 'text', text: 'Task mới', parent: root.id });
    expect(t2.objects[1].text).toBe('Task 2');
    expect(ids(tasksOf(sl, lesson.id))).toEqual([t1.id, t2.id]);
    // Layer mới theo kiểu đọc từ sổ: kiểu media có `media` mặc định, bài học có khung và `lesson`.
    expect(newLayerOfKind('audio', c.frame, 3)).toMatchObject({ kind: 'audio', name: 'Audio 3' });
    expect(newLayerOfKind('audio', c.frame, 3).media).toEqual(LAYER_KINDS.audio.media);
    expect(newLayerOfKind('normal', c.frame, 2)).toMatchObject({ name: 'Layer 2', media: null });
    expect(newLayerOfKind('lesson', c.frame, 2).kind).toBe('lesson');
  });
  it('xuất rồi nhập lại course bản 4: giống hệt (so sâu)', async () => {
    const storage = new MemoryStorage();
    const res = await importCourseJson(exportCourseJson(course()), storage);
    expect(res.ok).toBe(true);
    expect(await storage.load('c_demo')).toEqual(course());
    expect(JSON.parse(exportCourseJson(course()))).toEqual(sample);
  });
});

describe('chuyển bản 3 → 4', () => {
  const migrated = () => {
    const v = validateCourse(v3());
    if (!v.ok) throw new Error(v.errors.join('; '));
    return v.course;
  };
  it('course bản 3 được nhận, nâng lên bản hiện tại và hợp lệ; dữ liệu đầu vào không bị sửa', () => {
    const input = v3();
    const v = validateCourse(input);
    expect(v).toMatchObject({ ok: true });
    if (v.ok) expect(v.course.formatVersion).toBe(FORMAT_VERSION);
    expect(input).toEqual(sampleV3);
  });
  it('mỗi Task thành một layer con đặt ngay sau layer bài học, theo thứ tự', () => {
    const sl = lesson1(migrated());
    expect(ids(sl.layers)).toEqual(['ly_base1', 'ly_lesson', 'tk1', 'tk2', 'tk3', 'ly_quiz']);
    for (const t of tasksOf(sl, 'ly_lesson')) {
      expect(t).toMatchObject({ kind: 'task', parent: 'ly_lesson', base: false });
      expect(t.media).toEqual({ onRevisit: 'reset' });
      expect(t.box).toBeUndefined();
      expect(t.props).toBeUndefined();
    }
    expect(tasksOf(sl, 'ly_lesson').map((t) => t.name)).toEqual(['Look and say', 'Words', 'Quiz']);
  });
  it('đối tượng của Task chuyển sang layer Task, bỏ khóa `task`; đối tượng chung ở lại layer bài học', () => {
    const sl = lesson1(migrated());
    expect(ids(layerById(sl, 'tk1').objects)).toEqual([
      'o_t1',
      'o_t1l',
      'o_t1r',
      'o_t1a',
      'o_t1b',
      'o_t1c',
    ]);
    expect(layerById(sl, 'tk2').objects).toHaveLength(16);
    expect(ids(layerById(sl, 'ly_lesson').objects)).toEqual(['o_all']);
    expect(JSON.stringify(sl)).not.toContain('"task":"tk');
    for (const l of sl.layers) for (const o of l.objects) expect('task' in o).toBe(false);
  });
  it('Block gốc khóa và phủ khung bài học; `showAnswer`, `hidden`, `look` giữ; bỏ chấm, layout, menu', () => {
    const sl = lesson1(migrated());
    const lesson = layerById(sl, 'ly_lesson');
    expect(lesson.box).toEqual({ x: 0, y: 0, w: 1920, h: 1080 });
    expect(lesson.props).toEqual({ hideOthers: true, blockBelow: true, pauseBase: false });
    for (const t of tasksOf(sl, 'ly_lesson')) {
      const root = rootBlockOf(t)!;
      expect(root).toMatchObject({
        locked: true,
        ...taskRootBox(lesson.box!, { ratio: '16:9', w: 1920, h: 1080 }),
      });
      expect(t.objects.filter((o) => !o.parent)).toEqual([root]);
    }
    expect(rootBlockOf(layerById(sl, 'tk1'))!.id).toBe('o_t1');
    expect(tasksOf(sl, 'ly_lesson').map((t) => t.task)).toEqual([
      { showAnswer: false, look: { bg: null, border: null }, hidden: false },
      { showAnswer: false, look: { bg: null, border: null }, hidden: false },
      { showAnswer: true, look: { bg: null, border: null }, hidden: false },
    ]);
    const text = JSON.stringify(sl);
    for (const gone of [
      '"grade"',
      '"tries":"perQuiz"',
      '"panes"',
      '"startTask"',
      '"menu"',
      '"teacher"',
    ])
      expect(text).not.toContain(gone);
  });
  it('ghi chú và lời giáo viên gộp thành Lesson plan', () => {
    const lesson = layerById(lesson1(migrated()), 'ly_lesson').lesson!;
    expect(lesson).toEqual({
      title: 'Animals',
      label: 'Unit 3',
      plan:
        '<h1>Lesson plan</h1><h2>Mục tiêu</h2><p>Học sinh nói được tên 3 con vật.</p>' +
        '<h3>Các bước</h3><ul><li>Warm-up 3 phút</li><li>Look and say</li></ul>' +
        '<figure data-kind="audio" data-src="asset:a_cat"></figure>' +
        '<h1>Task 1 · Look and say</h1><p>Hỏi: What is it?</p>',
    });
    // Nội dung đã là thẻ khối thì giữ nguyên; chữ có ký tự đặc biệt được thoát.
    expect(noteBodyToDoc('<p>sẵn</p>')).toBe('<p>sẵn</p>');
    expect(noteBodyToDoc('a < b & c')).toBe('<p>a &lt; b &amp; c</p>');
    expect(noteBodyToDoc('')).toBe('');
  });
  it('Task Quiz bản 3 thành Task thường có Nút mở layer chứa Quiz Card', () => {
    const sl = lesson1(migrated());
    const tk3 = layerById(sl, 'tk3');
    const root = rootBlockOf(tk3)!;
    const btn = tk3.objects.find((o) => o.type === 'button')!;
    expect(tk3.objects).toHaveLength(2);
    expect(btn.parent).toBe(root.id);
    expect(sl.triggers).toContainEqual({
      id: 't_tk3_open',
      event: 'click',
      source: btn.id,
      action: 'showLayer',
      target: 'ly_quiz',
      conds: [],
    });
    expect(sl.triggers).toHaveLength(2);
  });
  it('id Task trùng id khác thì layer Task nhận id mới và trigger vào / rời / mở Task trỏ theo', () => {
    const input = v3() as unknown as { scenes: { slides: Record<string, unknown>[] }[] };
    const sl = input.scenes[0].slides[0] as {
      layers: { lesson?: { tasks: { id: string }[] }; objects: { task?: string }[] }[];
      triggers: Record<string, unknown>[];
    };
    sl.layers[1].lesson!.tasks[0].id = 'o_title';
    for (const o of sl.layers[1].objects) if (o.task === 'tk1') o.task = 'o_title';
    sl.triggers.push(
      { id: 'tx', event: 'enterTask', source: 'o_title', action: 'showLayer', target: 'ly_quiz' },
      { id: 'ty', event: 'click', source: 'o_title', action: 'openTask', target: 'o_title' },
    );
    const v = validateCourse(input);
    expect(v).toMatchObject({ ok: true });
    if (!v.ok) return;
    const out = lesson1(v.course);
    expect(ids(tasksOf(out, 'ly_lesson'))).toEqual(['ly_o_title', 'tk2', 'tk3']);
    expect(layerById(out, 'ly_o_title').objects).toHaveLength(6);
    expect(out.triggers.find((t) => t.id === 'tx')!.source).toBe('ly_o_title');
    // Trigger bấm trên đối tượng trùng id giữ nguồn; đích "mở Task" trỏ sang layer Task mới.
    expect(out.triggers.find((t) => t.id === 'ty')).toMatchObject({
      source: 'o_title',
      target: 'ly_o_title',
    });
  });
  it('đối tượng đặt thẳng trong Task bản 3 vào Block gốc ở dạng tự do; Task không có Block được thêm Block gốc', () => {
    const input = v3() as unknown as {
      scenes: { slides: { layers: { box: unknown; objects: Record<string, unknown>[] }[] }[] }[];
    };
    const lesson = input.scenes[0].slides[0].layers[1];
    lesson.box = { x: 100, y: 50, w: 1600, h: 900 };
    lesson.objects.push({ ...obj('o_stray', { x: 400, y: 300 }), task: 'tk1' });
    lesson.objects.push({ ...obj('o_only', { x: 150, y: 80 }), task: 'tk3' });
    const v = validateCourse(input);
    expect(v).toMatchObject({ ok: true });
    if (!v.ok) return;
    const sl = lesson1(v.course);
    expect(layerById(sl, 'tk1').objects.find((o) => o.id === 'o_stray')).toMatchObject({
      parent: 'o_t1',
      free: true,
      x: 300,
      y: 250,
      order: 2,
    });
    const tk3 = layerById(sl, 'tk3');
    expect(rootBlockOf(tk3)).toMatchObject({ id: 'tk3_root', x: 120, y: 70, w: 1560, h: 860 });
    expect(tk3.objects.find((o) => o.id === 'o_only')).toMatchObject({
      parent: 'tk3_root',
      free: true,
      x: 50,
      y: 30,
    });
  });
  it('`owner` trỏ tới đối tượng không còn thì gỡ khi chuyển', () => {
    const input = v3() as unknown as {
      scenes: { slides: { layers: { owner: string | null }[] }[] }[];
    };
    input.scenes[0].slides[0].layers[2].owner = 'o_da_xoa';
    const v = validateCourse(input);
    expect(v).toMatchObject({ ok: true });
    if (v.ok) expect(layerById(lesson1(v.course), 'ly_quiz').owner).toBeNull();
  });
  it('dữ liệu đã ở dạng bản 4 đi qua hàm chuyển không đổi nội dung', () => {
    const out = migrateCourse({ ...course(), formatVersion: 3 }) as Course;
    expect(out).toEqual(course());
  });
});

describe('bất biến dữ liệu (SPEC §6.4)', () => {
  it('luật 1: Task thiếu cha', () => {
    const c = course();
    delete layerById(lesson1(c), 'tk1').parent;
    expectBroken(c, 'thiếu layer bài học cha');
  });
  it('luật 1: cha không phải Layer Bài học', () => {
    const c = course();
    layerById(lesson1(c), 'tk1').parent = 'ly_quiz';
    expectBroken(c, 'không phải Layer Bài học');
  });
  it('luật 1: cha nằm ở slide khác', () => {
    const c = course();
    layerById(lesson1(c), 'tk1').parent = 'ly_lesson2';
    expectBroken(c, 'không có trong cùng slide');
  });
  it('luật 2: chỉ Task có cha; không có cấp 2', () => {
    const c = course();
    layerById(lesson1(c), 'ly_quiz').parent = 'ly_lesson';
    expectBroken(c, 'chỉ layer Task mới có layer cha');
    const c2 = course();
    layerById(lesson1(c2), 'tk2').parent = 'tk1';
    expectBroken(c2, 'không phải Layer Bài học');
  });
  it('luật 3: mỗi slide tối đa 1 layer bài học', () => {
    const c = course();
    const sl = lesson1(c);
    sl.layers.push({ ...structuredClone(layerById(sl, 'ly_lesson')), id: 'ly_lesson_b' });
    expectBroken(c, 'tối đa 1');
  });
  it('luật 4: owner không tồn tại trong slide', () => {
    const c = course();
    layerById(lesson1(c), 'ly_hint').owner = 'o_khong_co';
    expectBroken(c, 'không có trong slide');
    // Đối tượng sở hữu nằm ở slide khác cũng không tính.
    const c2 = course();
    layerById(lesson1(c2), 'ly_hint').owner = 'o_card';
    expectBroken(c2, 'không có trong slide');
  });
  it('luật 5: Task có box hoặc props', () => {
    const c = course();
    layerById(lesson1(c), 'tk1').box = { x: 0, y: 0, w: 100, h: 100 };
    expectBroken(c, 'không có khung nội dung riêng');
    const c2 = course();
    layerById(lesson1(c2), 'tk1').props = { hideOthers: false };
    expectBroken(c2, 'không có thuộc tính layer');
  });
  it('luật 6: Task thiếu Block gốc, hoặc có đối tượng nằm ngoài Block gốc', () => {
    const c = course();
    layerById(lesson1(c), 'tk3').objects = [obj('o_text_only')];
    expectBroken(c, 'đúng một Block gốc');
    const c2 = course();
    layerById(lesson1(c2), 'tk3').objects.push(obj('o_ngoai'));
    expectBroken(c2, 'đúng một Block gốc');
    const c3 = course();
    layerById(lesson1(c3), 'tk3').objects = [];
    expectBroken(c3, 'đúng một Block gốc');
  });
  it('lần sửa làm hỏng bất biến bị hàm chỉnh sửa trung tâm từ chối, course giữ nguyên', () => {
    const store = opened();
    const before = store.getState().course;
    const ok = store.edit('xóa Block gốc', (d) => {
      d.scenes[0].slides[0].layers[2].objects = [];
    });
    expect(ok).toBe(false);
    expect(store.getState().course).toBe(before);
    expect(store.getState().lastError).toContain('Block gốc');
  });
});

describe('nhân đôi slide, scene (SPEC §6.4)', () => {
  it('cloneSlide đổi lại parent, owner và trigger sang id mới', () => {
    const src = lesson1();
    const copy = cloneSlide(src);
    expect(copy.layers.map((l) => l.kind)).toEqual(src.layers.map((l) => l.kind));
    const old = new Set(src.layers.flatMap((l) => [l.id, ...ids(l.objects)]));
    for (const l of copy.layers) {
      expect(old.has(l.id)).toBe(false);
      for (const o of l.objects) expect(old.has(o.id)).toBe(false);
    }
    const lesson = lessonOf(copy)!;
    const tasks = tasksOf(copy, lesson.id);
    expect(tasks).toHaveLength(4);
    expect(tasks.map((t) => t.name)).toEqual(['Look and say', 'Words', 'Practice', 'Quiz']);
    // Layer phụ của Task 1 vẫn do nút "Gợi ý" của bản sao Task 1 sở hữu.
    const hintBtn = tasks[0].objects.find((o) => o.name === 'Gợi ý')!;
    const hint = copy.layers.find((l) => l.name === 'Gợi ý (Task 1)')!;
    expect(hint.owner).toBe(hintBtn.id);
    // Trigger: "Làm ngay Task 3" trỏ tới bản sao Task 3; nút Gợi ý mở bản sao layer phụ.
    const go3 = copy.layers[0].objects.find((o) => o.name === 'Làm ngay Task 3')!;
    expect(copy.triggers.find((t) => t.source === go3.id)).toMatchObject({
      action: 'openTask',
      target: tasks[2].id,
    });
    expect(copy.triggers.find((t) => t.source === hintBtn.id)!.target).toBe(hint.id);
    expect(copy.triggers).toHaveLength(src.triggers.length);
  });
  it('course có slide nhân đôi và scene nhân đôi vẫn hợp lệ; bài học bản sao độc lập', () => {
    const c = course();
    c.scenes[0].slides.splice(1, 0, cloneSlide(c.scenes[0].slides[0]));
    c.scenes.push({ id: 'sc_copy', name: 'Bản sao', slides: c.scenes[0].slides.map(cloneSlide) });
    expect(validateCourse(c)).toMatchObject({ ok: true });
    const copy = c.scenes[0].slides[1];
    expect(tasksOf(copy, 'ly_lesson')).toEqual([]);
    expect(ids(tasksOf(c.scenes[0].slides[0], 'ly_lesson'))).toEqual(['tk1', 'tk2', 'tk3', 'tk4']);
  });
});

describe('nhân đôi layer (SPEC §6.7)', () => {
  it('cây layer: Task kèm layer phụ; bài học kèm mọi Task và layer phụ của chúng', () => {
    const sl = lesson1();
    expect(ids(layerTree(sl, 'tk1'))).toEqual(['tk1', 'ly_hint']);
    expect(ids(layerTree(sl, 'tk3'))).toEqual(['tk3']);
    expect(ids(layerTree(sl, 'ly_lesson'))).toEqual([
      'ly_lesson',
      'tk1',
      'tk2',
      'tk3',
      'tk4',
      'ly_hint',
      'ly_quiz',
    ]);
    expect(layerTree(sl, 'khong_co')).toEqual([]);
  });
  it('bản sao Task đứng ngay sau bản gốc, chép layer phụ (owner mới) và trigger (nguồn, đích mới)', () => {
    const c = course();
    const sl = lesson1(c);
    const plan = planLayerCopy(sl, 'tk1')!;
    expect(plan.at).toBe(3);
    expect(plan.layers).toHaveLength(2);
    const [task, hint] = plan.layers;
    expect(task).toMatchObject({
      kind: 'task',
      parent: 'ly_lesson',
      name: 'Look and say (bản sao)',
    });
    expect(task.id).toBe(plan.rootId);
    expect(task.objects).toHaveLength(layerById(sl, 'tk1').objects.length);
    const hintBtn = task.objects.find((o) => o.name === 'Gợi ý')!;
    const pic = task.objects.find((o) => o.name === 'Hình mèo')!;
    expect(hintBtn.id).not.toBe('o_t1hint');
    expect(hint).toMatchObject({ kind: 'normal', owner: hintBtn.id, name: 'Gợi ý (Task 1)' });
    expect(hint.id).not.toBe('ly_hint');
    expect(plan.triggers).toHaveLength(2);
    expect(plan.triggers.find((t) => t.action === 'zoomObj')).toMatchObject({
      source: pic.id,
      target: pic.id,
    });
    expect(plan.triggers.find((t) => t.action === 'showLayer')).toMatchObject({
      source: hintBtn.id,
      target: hint.id,
    });
    for (const t of plan.triggers) expect(['t3', 't4']).not.toContain(t.id);
    insertLayerCopy(sl, plan);
    expect(ids(tasksOf(sl, 'ly_lesson'))).toEqual(['tk1', task.id, 'tk2', 'tk3', 'tk4']);
    expect(sl.layers.indexOf(hint)).toBe(4);
    expect(sl.triggers).toHaveLength(7);
    expect(validateCourse(c)).toMatchObject({ ok: true });
    // Bản gốc không đổi.
    expect(layerById(sl, 'ly_hint').owner).toBe('o_t1hint');
  });
  it('layer bài học không nhân đôi được trong cùng slide (tối đa 1)', () => {
    expect(planLayerCopy(lesson1(), 'ly_lesson')).toBeNull();
    expect(planLayerCopy(lesson1(), 'khong_co')).toBeNull();
  });
  it('layer thường: bản sao đứng trên cùng, không còn owner; chép cả layer sở hữu của nó', () => {
    const c = course();
    const sl = lesson1(c);
    const plan = planLayerCopy(sl, 'ly_hint')!;
    expect(plan.at).toBe(sl.layers.length);
    expect(plan.layers).toHaveLength(1);
    expect(plan.layers[0]).toMatchObject({ owner: null, name: 'Gợi ý (Task 1) (bản sao)' });
    expect(plan.triggers).toEqual([]);
    // Layer nền có nút sở hữu một layer phụ: nhân đôi thì layer phụ đi theo, trigger trỏ lại bản sao.
    sl.layers.push({ ...newLayer(false, 'Của Start'), id: 'ly_own', owner: 'o_start' });
    sl.triggers.push({
      id: 't9',
      event: 'click',
      source: 'o_start',
      action: 'showLayer',
      target: 'ly_own',
    });
    const copy = cloneLayerTree(sl, 'ly_base1')!;
    expect(copy.layers).toHaveLength(2);
    expect(copy.layers[0].base).toBe(false);
    const start = copy.layers[0].objects.find((o) => o.name === 'Bắt đầu')!;
    expect(copy.layers[1].owner).toBe(start.id);
    expect(
      copy.triggers.find((t) => t.source === start.id && t.target === copy.layers[1].id),
    ).toBeTruthy();
    // Trigger có đích ngoài cây giữ đích cũ (mở layer bài học gốc).
    expect(
      copy.triggers.find((t) => t.source === start.id && t.target === 'ly_lesson'),
    ).toBeTruthy();
  });
});

describe('xóa layer (SPEC §6.7, §8.8)', () => {
  it('hậu quả xóa Task: layer phụ và trigger của Task', () => {
    const sl = lesson1();
    const impact = deleteLayerImpact(sl, 'tk1');
    expect(ids(impact.layers)).toEqual(['tk1', 'ly_hint']);
    expect(impact.tasks).toEqual([]);
    expect(ids(impact.owned)).toEqual(['ly_hint']);
    expect(ids(impact.triggers)).toEqual(['t3', 't4']);
    expect(impact.objects).toBe(
      layerById(sl, 'tk1').objects.length + layerById(sl, 'ly_hint').objects.length,
    );
    // Task 3 là đích của nút "Làm ngay Task 3" trên layer nền.
    expect(ids(deleteLayerImpact(sl, 'tk3').triggers)).toEqual(['t2']);
  });
  it('hậu quả xóa layer bài học: mọi Task, layer phụ và trigger', () => {
    const sl = lesson1();
    const impact = deleteLayerImpact(sl, 'ly_lesson');
    expect(ids(impact.tasks)).toEqual(['tk1', 'tk2', 'tk3', 'tk4']);
    expect(ids(impact.owned)).toEqual(['ly_hint', 'ly_quiz']);
    expect(impact.layers).toHaveLength(7);
    expect(ids(impact.triggers)).toEqual(['t1', 't2', 't3', 't4', 't5']);
  });
  it('xóa layer bài học trong một bước hoàn tác, không để Task mồ côi; hoàn tác trả đủ', () => {
    const store = opened();
    const before = store.getState().course!;
    const ok = store.edit('Xóa layer', (d) => {
      removeLayerTree(d.scenes[0].slides[0], 'ly_lesson');
    });
    expect(ok).toBe(true);
    const sl = store.getState().course!.scenes[0].slides[0];
    expect(ids(sl.layers)).toEqual(['ly_base1']);
    expect(sl.triggers).toEqual([]);
    store.undo();
    expect(store.getState().course).toBe(before);
    expect(store.getState().course).toEqual(course());
    expect(store.getState().canUndo).toBe(false);
  });
  it('xóa một Task: layer phụ và trigger của nó mất theo, Task khác giữ; layer nền không xóa được', () => {
    const store = opened();
    expect(
      store.edit('Xóa Task', (d) => {
        removeLayerTree(d.scenes[0].slides[0], 'tk1');
      }),
    ).toBe(true);
    const sl = store.getState().course!.scenes[0].slides[0];
    expect(ids(sl.layers)).toEqual(['ly_base1', 'ly_lesson', 'tk2', 'tk3', 'tk4', 'ly_quiz']);
    expect(ids(sl.triggers)).toEqual(['t1', 't2', 't5']);
    store.undo();
    expect(store.getState().course).toEqual(course());
    const plain = lesson1();
    expect(removeLayerTree(plain, 'ly_base1')).toBe(false);
    expect(plain.layers).toHaveLength(8);
  });
});

describe('thứ tự layer và Task', () => {
  it('Task đổi thứ tự trong cùng bài học; thả ra ngoài thì từ chối', () => {
    const sl = lesson1();
    expect(moveLayerIn(sl, 'tk3', 2)).toBe(true);
    expect(ids(tasksOf(sl, 'ly_lesson'))).toEqual(['tk3', 'tk1', 'tk2', 'tk4']);
    expect(moveLayerIn(sl, 'tk3', 6)).toBe(true);
    expect(ids(tasksOf(sl, 'ly_lesson'))).toEqual(['tk1', 'tk2', 'tk4', 'tk3']);
    const order = ids(sl.layers);
    expect(moveLayerIn(sl, 'tk1', 1)).toBe(false);
    expect(moveLayerIn(sl, 'tk1', 8)).toBe(false);
    expect(ids(sl.layers)).toEqual(order);
    expect(ids(sl.layers).slice(0, 2)).toEqual(['ly_base1', 'ly_lesson']);
  });
  it('dời layer bài học thì các Task đi theo; layer nền đứng yên', () => {
    const sl = lesson1();
    expect(moveLayerIn(sl, 'ly_lesson', 8)).toBe(true);
    expect(ids(sl.layers)).toEqual([
      'ly_base1',
      'ly_hint',
      'ly_quiz',
      'ly_lesson',
      'tk1',
      'tk2',
      'tk3',
      'tk4',
    ]);
    expect(moveLayerIn(sl, 'ly_base1', 3)).toBe(false);
    // Layer thường dời như cũ; không chen xuống dưới layer nền.
    expect(moveLayerIn(sl, 'ly_quiz', 0)).toBe(true);
    expect(ids(sl.layers).slice(0, 3)).toEqual(['ly_base1', 'ly_quiz', 'ly_hint']);
  });
});

describe('Block gốc của Task (SPEC §6.5)', () => {
  it('đổi khung nội dung của bài học: Block gốc của mọi Task đổi theo', () => {
    const c = course();
    const sl = lesson1(c);
    const lesson = layerById(sl, 'ly_lesson');
    lesson.box = { x: 100, y: 80, w: 1500, h: 900 };
    syncTaskRoots(sl, lesson, c.frame);
    for (const t of tasksOf(sl, 'ly_lesson'))
      expect(rootBlockOf(t)).toMatchObject({ x: 120, y: 100, w: 1460, h: 860 });
    expect(validateCourse(c)).toMatchObject({ ok: true });
    lesson.box = null;
    syncTaskRoots(sl, lesson, c.frame);
    expect(rootBlockOf(layerById(sl, 'tk2'))).toMatchObject({ x: 20, y: 20, w: 1880, h: 1040 });
  });
  it('đối tượng đặt thẳng lên layer Task được đưa vào Block gốc ở dạng tự do, giữ vị trí; một bước hoàn tác', () => {
    const store = opened();
    const ok = store.edit('Chèn Text', (d) => {
      d.scenes[0].slides[0].layers[2].objects.push(
        obj('o_new', { x: 500, y: 400, sizing: { w: 'fill' } }),
      );
    });
    expect(ok).toBe(true);
    const tk1 = store.getState().course!.scenes[0].slides[0].layers[2];
    expect(tk1.id).toBe('tk1');
    const added = tk1.objects.find((o) => o.id === 'o_new')!;
    expect(added).toMatchObject({ parent: 'o_t1', free: true, x: 180, y: 230, order: 2 });
    expect(added.sizing).toBeUndefined();
    expect(tk1.objects.filter((o) => !o.parent)).toHaveLength(1);
    store.undo();
    expect(store.getState().course).toEqual(course());
  });
  it('adoptStrays chỉ áp cho Task có Block gốc; layer thường giữ nguyên', () => {
    const sl = lesson1();
    const base = layerById(sl, 'ly_base1');
    const n = base.objects.length;
    expect(adoptStrays(base)).toBe(false);
    expect(base.objects.filter((o) => !o.parent)).toHaveLength(n);
    const tk4 = layerById(sl, 'tk4');
    expect(adoptStrays(tk4)).toBe(false);
    tk4.objects.push(obj('o_a', { x: 330, y: 180 }), obj('o_b', { x: 320, y: 170 }));
    expect(adoptStrays(tk4)).toBe(true);
    expect(tk4.objects.find((o) => o.id === 'o_a')).toMatchObject({
      parent: 'o_t4',
      x: 10,
      y: 10,
      order: 1,
    });
    expect(tk4.objects.find((o) => o.id === 'o_b')).toMatchObject({
      parent: 'o_t4',
      x: 0,
      y: 0,
      order: 2,
    });
  });
});

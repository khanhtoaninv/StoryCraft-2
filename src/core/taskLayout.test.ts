// Mốc 7 · đợt 7.3: mẫu bố cục của Block gốc (SPEC §6.5), dời layer quanh cây bài học, giữ ngữ cảnh
// khi đổi Task (SPEC §6.7).
import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { childrenOf, moveLayerIn, newLesson, newTask, rootBlockOf } from './courseOps';
import { MemoryStorage } from './storage';
import { EditorStore } from './store';
import {
  applyRootLayout,
  lastPaneOf,
  ROOT_PRESETS,
  rootLayoutChangesTree,
  rootPanes,
  rootPresetOf,
  swapRootPanes,
  taskObjectCount,
} from './taskLayout';
import type { Course, Layer, Obj, Slide } from './types';
import { invariantErrors, validateCourse } from './validate';

const FRAME = { ratio: '16:9', w: 1920, h: 1080 } as const;
const course = () => structuredClone(sample) as unknown as Course;
const ids = (list: { id: string }[]) => list.map((x) => x.id);
const names = (list: Obj[]) => list.map((o) => o.name);

/** Task tự do có tiêu đề, hai Text trong luồng và một Text tự do. */
function freshTask(): Layer {
  const task = newTask(newLesson(FRAME), FRAME, 'T');
  const root = rootBlockOf(task)!;
  const mk = (name: string, order: number, free = false): Obj => ({
    id: `o_${name}`,
    type: 'text',
    name,
    x: free ? 400 : 0,
    y: free ? 300 : 0,
    w: 200,
    h: 60,
    text: name,
    parent: root.id,
    order,
    ...(free ? { free: true } : {}),
  });
  task.objects.push(mk('A', 1), mk('B', 2), mk('Tự do', 9, true));
  return task;
}
const flow = (task: Layer, id: string) => childrenOf(task, id).filter((o) => !o.free);

describe('mẫu bố cục của Block gốc', () => {
  it('Task mới là "1 màn"; mọi mẫu đều suy ngược lại được từ cây Block', () => {
    expect(rootPresetOf(freshTask())).toBe('one');
    for (const p of ROOT_PRESETS) {
      const task = freshTask();
      expect(applyRootLayout(task, p.id)).toBe(true);
      expect(rootPresetOf(task)).toBe(p.id);
      expect(rootPanes(task)?.length ?? 1).toBe(p.panes);
    }
  });

  it('1 màn → 2 màn: nội dung trong luồng vào màn trái, đối tượng tự do giữ chỗ, không mất gì', () => {
    const task = freshTask();
    const root = rootBlockOf(task)!;
    const before = taskObjectCount(task);
    expect(rootLayoutChangesTree(task, 'two-30')).toBe(true);
    applyRootLayout(task, 'two-30');
    const panes = rootPanes(task)!;
    expect(names(panes)).toEqual(['Màn trái', 'Màn phải']);
    expect(panes.map((p) => p.sizing?.grow)).toEqual([3, 7]);
    expect(names(flow(task, panes[0].id))).toEqual(['Tiêu đề', 'A', 'B']);
    expect(flow(task, panes[1].id)).toHaveLength(0);
    const free = task.objects.find((o) => o.name === 'Tự do')!;
    expect(free).toMatchObject({ parent: root.id, free: true, x: 400, y: 300 });
    expect(taskObjectCount(task)).toBe(before + 2);
    expect(root.layout).toMatchObject({ mode: 'flex', dir: 'row' });
    // Block gốc vẫn là đối tượng cấp ngoài cùng đầu tiên (luật 6).
    expect(rootBlockOf(task)?.id).toBe(root.id);
  });

  it('đổi tỉ lệ 2 màn không đổi cây Block; "Đổi bên" đổi chỗ hai màn kèm bề rộng', () => {
    const task = freshTask();
    applyRootLayout(task, 'two-30');
    expect(rootLayoutChangesTree(task, 'two-60')).toBe(false);
    const idsBefore = ids(rootPanes(task)!);
    applyRootLayout(task, 'two-60');
    expect(ids(rootPanes(task)!)).toEqual(idsBefore);
    expect(rootPresetOf(task)).toBe('two-60');
    expect(swapRootPanes(task)).toBe(true);
    expect(ids(rootPanes(task)!)).toEqual([...idsBefore].reverse());
    expect(rootPresetOf(task)).toBe('two-40');
    expect(swapRootPanes(freshTask())).toBe(false);
  });

  it('bớt màn: nội dung màn thừa dồn vào màn cuối còn lại; về 1 màn thì nối theo thứ tự màn', () => {
    const task = freshTask();
    applyRootLayout(task, 'rows3');
    const [r1, r2, r3] = rootPanes(task)!;
    const move = (name: string, to: Obj, order: number) =>
      Object.assign(
        task.objects.find((o) => o.name === name)!,
        { parent: to.id, order },
      );
    move('A', r2, 0);
    move('B', r3, 0);
    applyRootLayout(task, 'two-50');
    const panes = rootPanes(task)!;
    expect(ids(panes)).toEqual([r1.id, r2.id]);
    expect(names(flow(task, panes[1].id))).toEqual(['A', 'B']);
    expect(task.objects.some((o) => o.id === r3.id)).toBe(false);
    applyRootLayout(task, 'one');
    const root = rootBlockOf(task)!;
    expect(rootPanes(task)).toBeNull();
    expect(names(flow(task, root.id))).toEqual(['Tiêu đề', 'A', 'B']);
    expect(task.objects.find((o) => o.name === 'Tự do')).toMatchObject({ x: 400, y: 300 });
    expect(root.layout).toMatchObject({ mode: 'flex', dir: 'column' });
  });

  it('màn cuối nhận đối tượng chuyển tới; Task 1 màn thì là Block gốc', () => {
    const task = freshTask();
    expect(lastPaneOf(task)?.id).toBe(rootBlockOf(task)!.id);
    applyRootLayout(task, 'grid4');
    expect(lastPaneOf(task)?.name).toBe('Ô 4');
  });

  it('course mẫu: áp mẫu vào Task thật vẫn hợp lệ và không vi phạm bất biến', () => {
    const c = course();
    const sl = c.scenes[0].slides[0];
    for (const p of ROOT_PRESETS) {
      const copy = structuredClone(c);
      const s2 = copy.scenes[0].slides[0];
      for (const t of s2.layers.filter((l) => l.kind === 'task')) applyRootLayout(t, p.id);
      expect(invariantErrors(copy)).toEqual([]);
      expect(validateCourse(copy).ok).toBe(true);
      const count = (s: Slide) =>
        s.layers.flatMap((l) => l.objects).filter((o) => o.type !== 'block').length;
      expect(count(s2)).toBe(count(sl));
    }
  });
});

describe('mẫu bố cục cho Block con bất kỳ (0.7.32, SPEC §6.5)', () => {
  /** Task có một Block con "Cột" (trong luồng của Block gốc) chứa hai Text. */
  function taskWithInner(): { task: Layer; inner: Obj } {
    const task = freshTask();
    const root = rootBlockOf(task)!;
    const inner: Obj = {
      id: 'o_inner',
      type: 'block',
      name: 'Cột',
      x: 0,
      y: 0,
      w: 400,
      h: 300,
      rot: 0,
      hidden: false,
      locked: false,
      group: null,
      clip: false,
      parent: root.id,
      order: 5,
      layout: { mode: 'flex', dir: 'column', wrap: false, gap: 20, padding: 0 },
    } as Obj;
    task.objects.push(inner);
    for (const [i, n] of ['C1', 'C2'].entries())
      task.objects.push({
        id: `o_${n}`,
        type: 'text',
        name: n,
        x: 0,
        y: 0,
        w: 100,
        h: 40,
        text: n,
        parent: inner.id,
        order: i,
      } as Obj);
    return { task, inner };
  }

  it('áp "2 màn 50/50" vào Block con: chỉ cây bên trong đổi, không mất đối tượng', () => {
    const { task, inner } = taskWithInner();
    const rootBefore = rootBlockOf(task)!.layout;
    expect(rootPresetOf(task, inner.id)).toBe('one');
    expect(rootLayoutChangesTree(task, 'two-50', inner.id)).toBe(true);
    expect(applyRootLayout(task, 'two-50', inner.id)).toBe(true);
    expect(rootPresetOf(task, inner.id)).toBe('two-50');
    const panes = rootPanes(task, inner.id)!;
    expect(panes).toHaveLength(2);
    expect(names(flow(task, panes[0].id))).toEqual(['C1', 'C2']);
    expect(task.objects.filter((o) => o.name === 'C1' || o.name === 'C2')).toHaveLength(2);
    // Block gốc và các đối tượng khác của Task không đổi.
    expect(rootBlockOf(task)!.layout).toEqual(rootBefore);
    expect(names(flow(task, rootBlockOf(task)!.id))).toEqual(['Tiêu đề', 'A', 'B', 'Cột']);
    expect(swapRootPanes(task, inner.id)).toBe(true);
    expect(rootPresetOf(task, inner.id)).toBe('two-50');
  });
  it('Block con có thể lồng thêm một cấp nữa; mọi mẫu giữ dữ liệu hợp lệ', () => {
    const { task, inner } = taskWithInner();
    applyRootLayout(task, 'rows3', inner.id);
    const row2 = rootPanes(task, inner.id)![1];
    expect(applyRootLayout(task, 'grid4', row2.id)).toBe(true);
    expect(rootPanes(task, row2.id)).toHaveLength(4);
    expect(applyRootLayout(task, 'one', inner.id)).toBe(true);
    expect(
      flow(task, inner.id)
        .filter((o) => o.type === 'text')
        .map((o) => o.name)
        .sort(),
    ).toEqual(['C1', 'C2']);
  });
  it('id không phải Block thì không áp', () => {
    const { task } = taskWithInner();
    expect(applyRootLayout(task, 'two-50', 'o_A')).toBe(false);
    expect(applyRootLayout(task, 'two-50', 'khong_co')).toBe(false);
  });
});

describe('dời layer quanh cây bài học', () => {
  it('layer thường không chen được vào giữa bài học và các Task của nó', () => {
    const sl = course().scenes[0].slides[0];
    // [base, lesson, tk1..tk4, hint, quiz]: thả layer Quiz vào trước tk2 thì đứng sau Task cuối.
    expect(moveLayerIn(sl, 'ly_quiz', 3)).toBe(true);
    expect(ids(sl.layers)).toEqual([
      'ly_base1',
      'ly_lesson',
      'tk1',
      'tk2',
      'tk3',
      'tk4',
      'ly_quiz',
      'ly_hint',
    ]);
    // Thả xuống dưới bài học vẫn được.
    expect(moveLayerIn(sl, 'ly_hint', 1)).toBe(true);
    expect(ids(sl.layers).slice(0, 3)).toEqual(['ly_base1', 'ly_hint', 'ly_lesson']);
  });
});

describe('giữ ngữ cảnh khi đổi Task (gotoLayer carry)', () => {
  const open = () => {
    const store = new EditorStore(new MemoryStorage());
    store.open(course());
    return store;
  };
  it('chọn đối tượng cùng loại, cùng tên ở Task mới và giữ phần của card', () => {
    const store = open();
    store.gotoLayer('tk3');
    const quiz = store.layer.objects.find((o) => o.type === 'quizCard')!;
    store.select([quiz.id], { part: 'q' });
    expect(store.gotoLayer('tk4', { carry: true })).toBe(true);
    const twin = store.layer.objects.find((o) => o.type === 'quizCard')!;
    expect(store.getState()).toMatchObject({ layerId: 'tk4', sel: [twin.id], part: 'q' });
    expect(store.getState().scope).toBe(twin.parent);
  });
  it('không có đối tượng tương ứng: không chọn gì và trả về false', () => {
    const store = open();
    store.gotoLayer('tk3');
    const quiz = store.layer.objects.find((o) => o.type === 'quizCard')!;
    store.select([quiz.id], { part: 'q' });
    expect(store.gotoLayer('tk1', { carry: true })).toBe(false);
    expect(store.getState()).toMatchObject({ layerId: 'tk1', sel: [], part: null, scope: null });
  });
  it('không bật carry hoặc không chọn gì: như cũ (bỏ chọn, trả về true)', () => {
    const store = open();
    store.gotoLayer('tk3');
    expect(store.gotoLayer('tk4', { carry: true })).toBe(true);
    const quiz = store.layer.objects.find((o) => o.type === 'quizCard')!;
    store.select([quiz.id]);
    expect(store.gotoLayer('tk3')).toBe(true);
    expect(store.getState().sel).toEqual([]);
    expect(store.gotoLayer('khong_co')).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { DEFAULT_THEME } from '../lecture/theme';
import { cloneObjects, deleteImpact, frameFor, newCourse, rescaleCourse } from './courseOps';
import { exportCourseJson, importCourseJson } from './io';
import { MemoryStorage, TRASH_DAYS } from './storage';
import { EditorStore, HISTORY_LIMIT } from './store';
import { migrateCourse } from './migrate';
import { FORMAT_VERSION, type Course, type Obj } from './types';
import { parseCourseJson, validateCourse } from './validate';

const course = () => structuredClone(sample) as unknown as Course;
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
  const storage = new MemoryStorage();
  const store = new EditorStore(storage);
  let t = 0;
  store.now = () => t;
  store.open(c);
  return { store, storage, tick: (ms: number) => (t += ms) };
}
const title = (s: EditorStore) => s.getState().course!.title;

describe('kiểm hợp lệ khi nạp (mốc 1)', () => {
  it('course mẫu hợp lệ', () => {
    expect(validateCourse(course())).toMatchObject({ ok: true });
  });
  it('course mới tạo hợp lệ ở cả 4 tỉ lệ', () => {
    for (const r of ['16:9', '9:16', '4:3', '3:4'] as const) {
      const c = newCourse('x', r, DEFAULT_THEME);
      expect(validateCourse(c).ok).toBe(true);
      expect(Math.min(c.frame.w, c.frame.h)).toBe(1080);
    }
  });
  it('từ chối formatVersion lạ', () => {
    const v = validateCourse({ ...course(), formatVersion: 99 });
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.errors[0]).toContain('formatVersion');
  });
  it('từ chối sai cấu trúc, JSON hỏng, không phải đối tượng', () => {
    const bad = course() as unknown as { scenes: unknown };
    bad.scenes = 'x';
    expect(validateCourse(bad).ok).toBe(false);
    expect(parseCourseJson('{ hỏng').ok).toBe(false);
    expect(parseCourseJson('[1,2]').ok).toBe(false);
    expect(parseCourseJson('null').ok).toBe(false);
  });
  it('từ chối id trùng', () => {
    const c = course();
    const objs = c.scenes[0].slides[0].layers[0].objects;
    objs.push({ ...objs[0] });
    const v = validateCourse(c);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.errors[0]).toContain('trùng');
  });
});

describe('chuyển bản định dạng cũ lên bản hiện tại', () => {
  it('course mẫu đang ở bản hiện tại', () => {
    expect(course().formatVersion).toBe(FORMAT_VERSION);
  });
  it('course bản 1 được nhận và nâng lên bản hiện tại, nội dung giữ nguyên', () => {
    const v1 = { ...course(), formatVersion: 1 };
    const v = validateCourse(v1);
    expect(v.ok).toBe(true);
    if (v.ok) expect(v.course).toEqual(course());
    expect(v1.formatVersion).toBe(1); // không sửa dữ liệu đầu vào
  });
  it('mẫu bản 1 thiếu trường bắt buộc thì bỏ khi chuyển', () => {
    const v1 = {
      ...course(),
      formatVersion: 1,
      templates: [{ ten: 'cũ' }, { id: 'tp1', name: 'Mẫu', kind: 'block', objects: [] }],
    };
    const out = migrateCourse(v1) as Course;
    expect(out.templates).toEqual([{ id: 'tp1', name: 'Mẫu', kind: 'block', objects: [] }]);
    expect(validateCourse(v1).ok).toBe(true);
  });
  it('bản 2 → 3: `audio` của đối tượng và âm của từng hình gom thành `audios`', () => {
    const c = course() as unknown as Record<string, unknown> & Course;
    const objs = c.scenes[0].slides[0].layers[0].objects as unknown as Record<string, unknown>[];
    const base = { x: 0, y: 0, w: 10, h: 10 };
    objs.push(
      { ...base, id: 'o_m1', type: 'text', name: 'chỉ âm khi bấm', audio: 'asset:a' },
      { ...base, id: 'o_m2', type: 'text', name: 'giọng máy', audio: { tts: 'hi' } },
      { ...base, id: 'o_m3', type: 'text', name: 'không âm', audio: null },
      {
        ...base,
        id: 'o_m4',
        type: 'image',
        name: 'âm từng hình',
        audio: 'asset:own',
        img: {
          items: [{ kind: 'color' }, { kind: 'color', audio: 'asset:b' }, { kind: 'color' }],
        },
      },
    );
    c.scenes[0].slides[0].trash = [
      { ...base, id: 'o_m5', type: 'text', name: 'trong Trash', audio: 'asset:t' },
    ] as never;
    const v2 = { ...c, formatVersion: 2 };
    const v = validateCourse(v2);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.course.formatVersion).toBe(FORMAT_VERSION);
    const out = Object.fromEntries(
      v.course.scenes[0].slides[0].layers[0].objects.map((o) => [
        o.id,
        o as unknown as Record<string, unknown>,
      ]),
    );
    expect(out.o_m1.audios).toEqual(['asset:a']);
    expect(out.o_m2.audios).toEqual([{ tts: 'hi' }]);
    expect('audios' in out.o_m3).toBe(false);
    // Hình không có âm riêng ở bản 2 phát âm của đối tượng: điền âm đó vào ô trống.
    expect(out.o_m4.audios).toEqual(['asset:own', 'asset:b', 'asset:own']);
    expect(JSON.stringify(out.o_m4.img)).not.toContain('audio');
    for (const o of Object.values(out)) expect('audio' in o).toBe(false);
    expect(v.course.scenes[0].slides[0].trash?.[0]).toMatchObject({ audios: ['asset:t'] });
    expect(v2.formatVersion).toBe(2); // không sửa dữ liệu đầu vào
    expect('audio' in objs[objs.length - 1]).toBe(true);
  });
  it('bản mới hơn bản app hiểu được thì từ chối', () => {
    expect(validateCourse({ ...course(), formatVersion: FORMAT_VERSION + 1 }).ok).toBe(false);
  });
  it('khóa mới của bản 2 hợp lệ: cỡ theo %, trọng số, tên nhóm, mẫu', () => {
    const c = course();
    const objs = c.scenes[0].slides[0].layers[0].objects;
    objs[0].sizing = { w: 'fixed', h: 'fill', wPct: 40, grow: 2, minH: 10, maxH: 500 };
    objs[0].groupName = 'Cụm';
    c.templates = [
      {
        id: 'tp1',
        name: 'Mẫu',
        kind: 'block',
        objects: [obj('o_tpl', { type: 'block', layout: { mode: 'flex' } })],
      },
    ];
    expect(validateCourse(c).ok).toBe(true);
    objs[0].sizing = { wPct: 140 };
    expect(validateCourse(c).ok).toBe(false);
  });
});

describe('hàm chỉnh sửa trung tâm và hoàn tác (mốc 1)', () => {
  it('sửa → hoàn tác → làm lại', () => {
    const { store } = opened();
    const before = title(store);
    expect(
      store.edit('đổi tên', (d) => {
        d.title = 'Mới';
      }),
    ).toBe(true);
    expect(title(store)).toBe('Mới');
    expect(store.getState().canUndo).toBe(true);
    store.undo();
    expect(title(store)).toBe(before);
    expect(store.getState().canRedo).toBe(true);
    store.redo();
    expect(title(store)).toBe('Mới');
  });
  it('sửa mới xóa nhánh làm lại', () => {
    const { store } = opened();
    store.edit('a', (d) => {
      d.title = 'A';
    });
    store.undo();
    store.edit('b', (d) => {
      d.title = 'B';
    });
    expect(store.getState().canRedo).toBe(false);
  });
  it('giữ được ít nhất 100 bước hoàn tác', () => {
    const { store } = opened();
    const first = title(store);
    for (let i = 0; i < 100; i++)
      store.edit('sửa', (d) => {
        d.title = `T${i}`;
      });
    for (let i = 0; i < 100; i++) store.undo();
    expect(title(store)).toBe(first);
    expect(store.getState().canUndo).toBe(false);
    expect(HISTORY_LIMIT).toBeGreaterThanOrEqual(100);
  });
  it('gộp thao tác liên tiếp cùng khóa trong 1,5 giây thành một bước', () => {
    const { store, tick } = opened();
    const first = title(store);
    store.edit(
      'gõ',
      (d) => {
        d.title = 'a';
      },
      { merge: 'k' },
    );
    tick(1000);
    store.edit(
      'gõ',
      (d) => {
        d.title = 'ab';
      },
      { merge: 'k' },
    );
    tick(1400);
    store.edit(
      'gõ',
      (d) => {
        d.title = 'abc';
      },
      { merge: 'k' },
    );
    store.undo();
    expect(title(store)).toBe(first);
  });
  it('không gộp khi quá 1,5 giây hoặc khác khóa', () => {
    const { store, tick } = opened();
    store.edit(
      'gõ',
      (d) => {
        d.title = 'a';
      },
      { merge: 'k' },
    );
    tick(1600);
    store.edit(
      'gõ',
      (d) => {
        d.title = 'ab';
      },
      { merge: 'k' },
    );
    store.edit(
      'gõ',
      (d) => {
        d.title = 'abc';
      },
      { merge: 'khác' },
    );
    store.undo();
    expect(title(store)).toBe('ab');
    store.undo();
    expect(title(store)).toBe('a');
  });
  it('từ chối kết quả không hợp lệ và giữ nguyên dữ liệu', () => {
    const { store } = opened();
    const before = store.getState().course;
    const ok = store.edit('phá', (d) => {
      (d as unknown as { scenes: unknown[] }).scenes = [];
    });
    expect(ok).toBe(false);
    expect(store.getState().course).toBe(before);
    expect(store.getState().canUndo).toBe(false);
    expect(store.getState().lastError).toContain('phá');
  });
  it('course đã Hoàn thành thì không sửa, không hoàn tác', () => {
    const { store } = opened();
    store.edit('a', (d) => {
      d.title = 'A';
    });
    store.edit('khóa', (d) => {
      d.status = 'done';
    });
    expect(
      store.edit('b', (d) => {
        d.title = 'B';
      }),
    ).toBe(false);
    store.undo();
    expect(title(store)).toBe('A');
    expect(store.getState().course!.status).toBe('done');
  });
  it('tự lưu sau khi sửa và báo trạng thái', async () => {
    const { store, storage } = opened();
    store.edit('a', (d) => {
      d.title = 'Đã lưu';
    });
    expect(store.getState().saveStatus).toBe('saving');
    await store.flush();
    expect(store.getState().saveStatus).toBe('saved');
    expect((await storage.load('c_demo'))?.title).toBe('Đã lưu');
  });
  it('hoàn tác giữ lựa chọn trỏ tới thứ còn tồn tại', () => {
    const { store } = opened();
    store.edit('thêm', (d) => {
      d.scenes[0].slides[0].layers[0].objects.push(obj('o_new'));
    });
    store.select(['o_new']);
    store.undo();
    expect(store.getState().sel).toEqual([]);
  });
});

describe('lưu trữ và nhập / xuất (mốc 1)', () => {
  it('xuất rồi nhập lại giống hệt (so sâu)', async () => {
    const storage = new MemoryStorage();
    const res = await importCourseJson(exportCourseJson(course()), storage);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.renamed).toBe(false);
    expect(await storage.load('c_demo')).toEqual(course());
  });
  it('trùng id thì nhập thành bản sao, không ghi đè', async () => {
    const storage = new MemoryStorage();
    await storage.save({ ...course(), title: 'Gốc' });
    const res = await importCourseJson(exportCourseJson(course()), storage);
    expect(res.ok && res.renamed).toBe(true);
    expect((await storage.load('c_demo'))?.title).toBe('Gốc');
    expect(await storage.list()).toHaveLength(2);
  });
  it('tệp sai cấu trúc: báo lỗi, không ghi gì', async () => {
    const storage = new MemoryStorage();
    await storage.save(course());
    const res = await importCourseJson('{"formatVersion":1,"id":"x"}', storage);
    expect(res.ok).toBe(false);
    expect(await storage.list()).toHaveLength(1);
    expect(await storage.load('c_demo')).toEqual(course());
  });
  it('danh sách, nạp, xóa', async () => {
    const storage = new MemoryStorage();
    await storage.save(course());
    expect((await storage.list())[0]).toMatchObject({
      id: 'c_demo',
      ratio: '16:9',
      status: 'draft',
      rev: 1,
    });
    await storage.remove('c_demo');
    expect(await storage.load('c_demo')).toBeNull();
  });
  it('Thùng rác: xóa thì ẩn khỏi danh sách, khôi phục được; quá 30 ngày thì xóa hẳn', async () => {
    const storage = new MemoryStorage();
    await storage.save(course());
    await storage.trash('c_demo');
    expect(await storage.list()).toHaveLength(0);
    expect((await storage.listTrash())[0]).toMatchObject({ id: 'c_demo' });
    await storage.restore('c_demo');
    expect(await storage.list()).toHaveLength(1);
    expect(await storage.listTrash()).toHaveLength(0);
    // Quá hạn giữ: lần liệt kê Thùng rác kế tiếp xóa hẳn.
    await storage.trash('c_demo');
    const real = Date.now;
    Date.now = () => real() + (TRASH_DAYS + 1) * 24 * 60 * 60 * 1000;
    try {
      expect(await storage.listTrash()).toHaveLength(0);
    } finally {
      Date.now = real;
    }
    expect(await storage.load('c_demo')).toBeNull();
  });
});

describe('hàm dựng dữ liệu (mốc 2, 3)', () => {
  it('nhân bản đối tượng: id mới, nối lại parent và group', () => {
    const copies = cloneObjects([
      obj('b', { type: 'block', layout: { mode: 'flex' } }),
      obj('c1', { parent: 'b', group: 'g1' }),
      obj('c2', { parent: 'b', group: 'g1' }),
    ]);
    expect(new Set(copies.map((c) => c.id)).size).toBe(3);
    expect(copies.every((c) => !['b', 'c1', 'c2'].includes(c.id))).toBe(true);
    expect(copies[1].parent).toBe(copies[0].id);
    expect(copies[1].group).toBe(copies[2].group);
    expect(copies[1].group).not.toBe('g1');
  });
  it('hậu quả khi xóa: layer sở hữu và trigger trỏ tới', () => {
    const slide = course().scenes[0].slides[0];
    slide.layers[1].owner = 'o_start';
    const impact = deleteImpact(slide, ['o_start']);
    expect(impact.ownedLayers.map((l) => l.id)).toEqual(['ly_lesson']);
    expect(impact.triggers.map((t) => t.id)).toEqual(['t1']);
    expect(deleteImpact(slide, ['o_title'])).toEqual({ ownedLayers: [], triggers: [] });
  });
  it('đổi tỉ lệ khung co giãn tọa độ theo tỉ lệ', () => {
    const c = course();
    const before = c.scenes[0].slides[0].layers[0].objects[0];
    const { x, y, w, h } = before;
    rescaleCourse(c, '4:3');
    const after = c.scenes[0].slides[0].layers[0].objects[0];
    expect(c.frame).toEqual(frameFor('4:3'));
    expect(after.x).toBe(Math.round((x * 1440) / 1920));
    expect(after.w).toBe(Math.round((w * 1440) / 1920));
    expect([after.y, after.h]).toEqual([y, h]);
    expect(validateCourse(c).ok).toBe(true);
  });
});

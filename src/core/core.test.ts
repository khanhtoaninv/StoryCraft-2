import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { DEFAULT_THEME } from '../lecture/theme';
import { cloneObjects, deleteImpact, frameFor, newCourse, rescaleCourse } from './courseOps';
import { exportCourseJson, importCourseJson } from './io';
import { MemoryStorage } from './storage';
import { EditorStore, HISTORY_LIMIT } from './store';
import type { Course, Obj } from './types';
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
    const v = validateCourse({ ...course(), formatVersion: 2 });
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

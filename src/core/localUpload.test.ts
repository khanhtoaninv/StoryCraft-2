// Mốc 11 đợt 8: đưa dữ liệu trên máy lên tài khoản (gọi API giả), so bản trên máy với bản máy chủ.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ApiResult } from './apiClient';
import { sha256Hex, assetBytes } from './assetHash';
import { importLocal, normalizeForCompare, sameCourse, type LocalData } from './localUpload';
import type { Course, Template } from './types';

const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
const course = (id: string, title = id): Course => ({ ...structuredClone(SAMPLE), id, title });

/** Bản máy chủ: tài nguyên `data:` thành `r2:<sha256>` như `libToR2`. */
function asServer(c: Course): Course {
  const library = Object.fromEntries(
    Object.entries(c.library ?? {}).map(([id, a]) => {
      if (!a.src.startsWith('data:')) return [id, a];
      const hash = sha256Hex(assetBytes(a.src));
      return [id, { ...a, src: `r2:${hash}`, hash }];
    }),
  );
  return { ...c, library };
}

describe('so bản trên máy với bản máy chủ', () => {
  it('trùng khớp khi chỉ khác src tài nguyên (data: ↔ r2:) và thứ tự khóa', () => {
    const local = course('c1');
    expect(Object.values(local.library ?? {}).some((a) => a.src.startsWith('data:'))).toBe(true);
    const server = asServer(local);
    const reordered = JSON.parse(JSON.stringify(server, Object.keys(server).sort())) as Course;
    expect(sameCourse(local, server)).toBe(true);
    expect(normalizeForCompare(local)).toBe(normalizeForCompare({ ...server, ...reordered }));
  });

  it('khác khi mất dữ liệu (đổi chữ, mất tài nguyên, đổi nội dung ảnh)', () => {
    const local = course('c1');
    expect(sameCourse(local, { ...asServer(local), title: 'khác' })).toBe(false);
    const s = asServer(local);
    const [id] = Object.keys(s.library ?? {});
    expect(
      sameCourse(local, {
        ...s,
        library: { ...s.library, [id]: { ...s.library![id], src: 'r2:00' } },
      }),
    ).toBe(false);
    const rest = { ...s.library };
    delete rest[id];
    expect(sameCourse(local, { ...s, library: rest })).toBe(false);
  });
});

type Call = (m: string, p: string, b?: unknown) => Promise<ApiResult<unknown>>;
const ok = (data: unknown = {}): ApiResult<unknown> => ({ ok: true, data });
const no = (status: number, message = `Lỗi ${status}`): ApiResult<unknown> => ({
  ok: false,
  status,
  error: 'x',
  message,
  extra: {},
});

/** Máy chủ giả: nhớ bài, note; `owned` là bài của người khác. */
function fakeServer(had: string[] = [], owned: string[] = []) {
  const courses = new Map<string, Course>();
  const trash = new Set<string>();
  const notes: { course: string; lesson: string; body: string }[] = [];
  const log: string[] = [];
  const call: Call = async (m, p, b) => {
    log.push(`${m} ${p}`);
    const id = decodeURIComponent(/\/courses\/([^/]+)/.exec(p)?.[1] ?? '');
    if (m === 'GET' && p.includes('/courses/'))
      return had.includes(id) ? ok({}) : owned.includes(id) ? no(403) : no(404);
    if (m === 'PUT' && p.includes('/courses/')) {
      const body = b as { course: Course };
      if (body.course.title === 'hỏng') return no(422, 'Dữ liệu bài không hợp lệ');
      courses.set(id, body.course);
      return ok({ ok: true, seq: 0 });
    }
    if (m === 'POST' && p.endsWith('/trash')) {
      trash.add(id);
      return ok();
    }
    if (m === 'PUT' && p.includes('/notes/')) {
      const x = b as { lesson: string; body: string };
      notes.push({ course: decodeURIComponent(p.split('/notes/')[1]), ...x });
      return ok();
    }
    return no(404);
  };
  return { call: call as never, courses, trash, notes, log };
}

class FakeTemplates {
  had = new Set<string>(['t_had']);
  put = async (t: Template) => {
    this.had.add(t.id);
  };
  list = async () => [...this.had].map((id) => ({ id }) as Template);
}

const DATA: LocalData = {
  courses: [
    { course: course('c_a', 'Bài A'), trashed: false },
    { course: course('c_b', 'Bài B'), trashed: true },
    { course: course('c_had', 'Đã có'), trashed: false },
    { course: course('c_ng', 'Của người khác'), trashed: false },
    { course: course('c_bad', 'hỏng'), trashed: false },
    { course: course('c_skip', 'Không chọn'), trashed: false },
  ],
  notes: [
    { courseId: 'c_a', lessonId: 'l1', body: '<p>ghi</p>' },
    { courseId: 'c_a', lessonId: 'l2', body: '' },
  ],
  templates: [
    { id: 't_new', name: 'Mẫu mới', kind: 'object' } as Template,
    { id: 't_had', name: 'Mẫu cũ', kind: 'object' } as Template,
  ],
};

describe('importLocal', () => {
  it('đưa từng mục lên, báo đạt / đã có / lỗi; lỗi một mục không dừng mục khác', async () => {
    const srv = fakeServer(['c_had'], ['c_ng']);
    const tpl = new FakeTemplates();
    const seen: string[] = [];
    const out = await importLocal(
      'sch1',
      DATA,
      { courses: ['c_a', 'c_b', 'c_had', 'c_ng', 'c_bad'], notes: true, templates: true },
      { client: 'm1', call: srv.call, templates: tpl as never, onItem: (r) => seen.push(r.id) },
    );
    const by = Object.fromEntries(out.map((r) => [r.id, r.state]));
    expect(by).toEqual({
      c_a: 'ok',
      c_b: 'ok',
      c_had: 'had',
      c_ng: 'error',
      c_bad: 'error',
      'c_a/l1': 'ok',
      t_new: 'ok',
      t_had: 'had',
    });
    expect(seen).toEqual(out.map((r) => r.id));
    expect([...srv.courses.keys()]).toEqual(['c_a', 'c_b']);
    expect(srv.courses.get('c_a')).toEqual(DATA.courses[0].course);
    expect([...srv.trash]).toEqual(['c_b']);
    expect(srv.notes).toEqual([{ course: 'c_a', lesson: 'l1', body: '<p>ghi</p>' }]);
    expect(srv.log.some((l) => l.includes('c_skip'))).toBe(false);
    expect(out.find((r) => r.id === 'c_bad')?.message).toMatch(/không hợp lệ/);
  });

  it('bỏ Take note, Mẫu khi không chọn; dữ liệu trên máy không đổi', async () => {
    const before = JSON.stringify(DATA);
    const srv = fakeServer();
    const out = await importLocal(
      'sch1',
      DATA,
      { courses: ['c_a'], notes: false, templates: false },
      { client: 'm1', call: srv.call, templates: new FakeTemplates() as never },
    );
    expect(out.map((r) => r.id)).toEqual(['c_a']);
    expect(JSON.stringify(DATA)).toBe(before);
  });
});

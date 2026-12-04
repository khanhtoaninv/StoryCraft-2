// Dữ liệu giáo trình Giáo trình › Unit › Lesson (kế hoạch Giáo trình và Kiểm duyệt, mục 4.2): đọc dạng cũ, giữ mã
// nội bộ lesson, tách Level, mã trùng.
import { describe, expect, it } from 'vitest';
import {
  allEntries,
  allLessons,
  allRefs,
  codeFromName,
  duplicateCode,
  isLegacy,
  normalizeData,
  splitLegacy,
  unitEntry,
  unitEntryId,
} from './curriculumData';

const legacy = {
  code: 'OW',
  levels: [
    {
      id: 'L1',
      name: 'Level 1',
      units: [
        {
          id: 'u1',
          name: 'U1',
          quota: 6,
          lessons: [
            { id: 'k1', code: 'X-1', ref: 'a', set: [{ ref: 's', kind: 'pointer' }] },
            { ref: 'a', set: [] },
          ],
        },
      ],
    },
    {
      id: 'L2',
      name: 'Level 2',
      units: [{ id: 'u2', name: 'U2', lessons: [{ ref: 'b', set: [{ ref: 's', kind: 'own' }] }] }],
    },
  ],
  milestones: [{ kind: 'mid', after: 'u2' }],
};

describe('dạng cũ → dạng mới', () => {
  it('mã nội bộ lesson = mã bài chính cũ; trùng thì cái sau cấp mã mới; mục = bài chính rồi set', () => {
    const d = normalizeData(legacy, 'Oxford World');
    const [a, again] = d.units[0].lessons;
    expect(a).toMatchObject({ id: 'a', code: 'X-1', items: ['a', 's'] });
    expect(again.id).not.toBe('a');
    expect(again.items).toEqual(['a']);
    expect(allRefs(d)).toEqual(['a', 's', 'b']);
    expect(d.units.every((u) => u.code)).toBe(true);
  });

  it('chạy hai lần cho cùng kết quả', () => {
    const once = normalizeData(legacy, 'Oxford World');
    expect(isLegacy(legacy)).toBe(true);
    expect(isLegacy(once)).toBe(false);
    expect(normalizeData(once, 'Oxford World')).toEqual(once);
  });

  it('mỗi Level thành một giáo trình, mốc đi theo Unit', () => {
    const parts = splitLegacy(legacy, 'Oxford World');
    expect(parts.map((p) => p.name)).toEqual(['Oxford World', 'Oxford World · Level 2']);
    expect(parts.map((p) => p.data.code)).toEqual(['OW-1', 'OW-2']);
    expect(parts[0].data.milestones).toEqual([]);
    expect(parts[1].data.milestones).toEqual([{ kind: 'mid', after: 'u2' }]);
  });

  it('dạng rất cũ: số buổi các lesson gộp thành định mức; dữ liệu hỏng không ném lỗi', () => {
    const d = normalizeData(
      { units: [{ id: 'u1', name: 'U', lessons: [{ ref: 'a' }, { ref: 'b', sessions: 2 }] }] },
      'X',
    );
    expect(d.units[0].quota).toBe(3);
    expect(normalizeData('không phải JSON', 'X').units).toEqual([]);
  });
});

describe('mã', () => {
  it('tiền tố từ tên, bỏ dấu', () => {
    expect(codeFromName('Đọc hiểu nâng cao')).toBe('DHNC');
  });
  it('giữ mã đã nhập, báo mã Unit hoặc lesson trùng', () => {
    const d = normalizeData({
      code: 'OW',
      units: [
        {
          id: 'u1',
          code: 'OW-1',
          name: 'U1',
          lessons: [
            { id: 'x', code: 'A', name: 'x', items: [] },
            { id: 'y', code: 'B', name: 'y', items: [] },
          ],
        },
      ],
    });
    expect(duplicateCode(d)).toBeNull();
    d.units[0].lessons[1].code = 'A';
    expect(duplicateCode(d)).toBe('A');
  });
});

describe('đơn vị giảng dạy và Khởi tạo Bài giảng', () => {
  const raw = {
    code: 'OW',
    units: [
      { id: 'a', code: 'OW-1', name: 'Chỉ Unit', quota: 3, items: ['x', 'y', 'x'], lessons: [] },
      {
        id: 'b',
        code: 'OW-2',
        name: 'Có lesson',
        items: ['z'],
        info: { objective: 'Mục tiêu', content: '', activities: '' },
        lessons: [
          { id: 'k1', code: 'OW-2-1', name: 'L1', items: ['y', 'w'] },
          { id: 'k2', code: 'OW-2-2', name: 'L2', items: [] },
        ],
      },
      { id: 'c', code: 'OW-3', name: 'Trống', lessons: [] },
      {
        id: 'd',
        code: 'OW-4',
        name: 'Thông tin cũ',
        lessons: [],
        info: { objective: 'A\nB', content: '', activities: 'C' },
      },
    ],
  };

  it('Unit không có lesson mà có bài giảng thì đã khởi tạo; Unit trống thì chưa', () => {
    const d = normalizeData(raw, 'Oxford World');
    expect(d.units[0]).toMatchObject({ ready: true, items: ['x', 'y'] });
    expect(d.units[2].ready).toBeUndefined();
    expect(d.units[2].items).toEqual([]);
  });

  it('Unit vừa có bài giảng riêng vừa có lesson: bài giảng riêng thành lesson đầu giữ mã uo_<unit>, Unit thành nhóm', () => {
    const d = normalizeData(raw, 'Oxford World');
    const u = d.units[1];
    expect(u.ready).toBeUndefined();
    expect(u.items).toEqual([]);
    expect(u.lessons.map((k) => k.id)).toEqual([unitEntryId('b'), 'k1', 'k2']);
    expect(u.lessons[0]).toMatchObject({ ready: true, name: 'Có lesson', items: ['z'] });
    expect(u.lessons[0].body).toContain('Mục tiêu');
    expect(u.lessons[1].ready).toBe(true);
    expect(u.lessons[2].ready).toBeUndefined();
  });

  it('ba ô Thông tin cũ gộp thành một ô Nội dung có tiêu đề, bỏ ô trống', () => {
    const d = normalizeData(raw, 'Oxford World');
    expect(d.units[3]).toMatchObject({ ready: true });
    expect(d.units[3].body).toBe(
      '<p><b>Mục tiêu</b></p><p>A</p><p>B</p><p><b>Hoạt động</b></p><p>C</p>',
    );
    expect(d.units[3].body).not.toContain('Nội dung');
  });

  it('chuyển một lần rồi ổn định; dữ liệu cũ bị nhận ra, dữ liệu mới thì không', () => {
    expect(isLegacy(raw)).toBe(true);
    const d = normalizeData(raw, 'Oxford World');
    expect(isLegacy(d)).toBe(false);
    expect(normalizeData(d, 'Oxford World')).toEqual(d);
  });

  it('lộ trình và mục dùng chỉ gồm đơn vị giảng dạy đã khởi tạo', () => {
    const d = normalizeData(raw, 'Oxford World');
    expect(allLessons(d).map((k) => k.id)).toEqual([
      unitEntryId('a'),
      unitEntryId('b'),
      'k1',
      unitEntryId('d'),
    ]);
    expect(allEntries(d)[0]).toMatchObject({ code: 'OW-1', name: 'Chỉ Unit', own: true });
    expect(unitEntry(d.units[2])).toBeNull();
    expect(unitEntry(d.units[1])).toBeNull();
    expect(allRefs(d)).toEqual(['x', 'y', 'z', 'w']);
  });

  it('Gỡ Bài giảng (bỏ ready, body, items) làm đơn vị rời lộ trình; nhóm không giữ cờ ready', () => {
    const d = normalizeData(raw, 'Oxford World');
    const gone = normalizeData(
      {
        ...d,
        units: d.units.map((u) => (u.id === 'a' ? { ...u, ready: undefined, items: [] } : u)),
      },
      'Oxford World',
    );
    expect(gone.units[0].ready).toBeUndefined();
    expect(allLessons(gone).map((k) => k.id)).not.toContain(unitEntryId('a'));
    const bad = normalizeData(
      {
        code: 'X',
        units: [
          {
            id: 'g',
            code: 'X-1',
            name: 'G',
            ready: true,
            lessons: [{ id: 'l', code: 'X-1-1', name: 'L', items: [] }],
          },
        ],
      },
      'X',
    );
    expect(bad.units[0].ready).toBeUndefined();
    expect(isLegacy({ units: [{ id: 'g', ready: true, lessons: [{ id: 'l', items: [] }] }] })).toBe(
      true,
    );
  });
});

describe('Lesson Plan của lesson (0.13.3)', () => {
  it('giữ plan đã lọc ở lesson và Unit không chia lesson; lesson chưa khởi tạo thì bỏ', () => {
    const d = normalizeData(
      {
        code: 'X',
        units: [
          {
            id: 'u1',
            code: 'U1',
            name: 'Unit 1',
            lessons: [
              {
                id: 'l1',
                code: 'L1',
                name: 'A',
                ready: true,
                items: [],
                plan: '<p onclick="x">Bước 1</p>',
              },
              { id: 'l2', code: 'L2', name: 'B', plan: '<p>bỏ</p>', items: [] },
            ],
          },
          {
            id: 'u2',
            code: 'U2',
            name: 'Unit 2',
            ready: true,
            items: [],
            plan: '<h2>Kế hoạch</h2><p>Bước 1</p>',
          },
        ],
      },
      'X',
    );
    expect(d.units[0].lessons[0].plan).toBe('<p>Bước 1</p>');
    expect(d.units[0].lessons[1].plan).toBeUndefined();
    expect(d.units[1].plan).toBe('<h2>Kế hoạch</h2><p>Bước 1</p>');
    expect(normalizeData(d, 'X')).toEqual(d);
  });
});

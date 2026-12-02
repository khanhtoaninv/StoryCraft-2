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

describe('nội dung ở cấp Unit', () => {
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
        lessons: [{ id: 'k1', code: 'OW-2-1', name: 'L1', items: ['y', 'w'] }],
      },
      { id: 'c', code: 'OW-3', name: 'Trống', lessons: [] },
    ],
  };

  it('đọc nội dung riêng của Unit (không trùng) và Thông tin; dữ liệu cũ không có thì để trống', () => {
    const d = normalizeData(raw, 'Oxford World');
    expect(d.units[0].items).toEqual(['x', 'y']);
    expect(d.units[1].info).toEqual({ objective: 'Mục tiêu', content: '', activities: '' });
    expect(d.units[2].items).toEqual([]);
    expect(normalizeData(d, 'Oxford World')).toEqual(d);
  });

  it('Unit không có lesson là một bài của lộ trình; Unit có lesson thì chỉ lesson chiếm buổi', () => {
    const d = normalizeData(raw, 'Oxford World');
    expect(allLessons(d).map((k) => k.id)).toEqual([unitEntryId('a'), 'k1']);
    expect(unitEntry(d.units[2])).toBeNull();
  });

  it('mọi mục có nội dung gồm nội dung riêng của Unit rồi lesson; mục dùng gồm cả hai cấp', () => {
    const d = normalizeData(raw, 'Oxford World');
    expect(allEntries(d).map((k) => k.id)).toEqual([unitEntryId('a'), unitEntryId('b'), 'k1']);
    expect(allEntries(d)[0]).toMatchObject({ code: 'OW-1', name: 'Chỉ Unit', own: true });
    expect(allRefs(d)).toEqual(['x', 'y', 'z', 'w']);
  });
});

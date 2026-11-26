// Bản 3.2 đợt 3 (KIEN-TRUC 12.8 D2): dữ liệu giáo trình Level › Unit › Lesson, mã lesson, set con trỏ, định mức
// Unit; đọc dạng cũ (Q4, Q5).
import { describe, expect, it } from 'vitest';
import {
  allRefs,
  codeFromName,
  duplicateCode,
  fromApi,
  normalizeData,
  toApi,
} from './curriculumData';

describe('dạng cũ → bản 3.2 (Q4, Q5)', () => {
  it('Unit cũ vào một Level; số buổi các lesson gộp thành định mức; lesson thành bài chính, set rỗng', () => {
    const d = normalizeData(
      {
        units: [
          { id: 'u1', name: 'Unit 1', lessons: [{ ref: 'a' }, { ref: 'b', sessions: 2 }] },
          { id: 'u2', name: 'Unit 2', lessons: [{ ref: 'c' }] },
        ],
        milestones: [{ kind: 'mid', after: 'u1' }],
      },
      'Oxford World',
    );
    expect(d.code).toBe('OW');
    expect(d.levels).toHaveLength(1);
    expect(d.levels[0].units.map((u) => u.quota)).toEqual([3, 1]);
    expect(d.levels[0].units[0].lessons.map((k) => k.code)).toEqual(['OW-1-1-1', 'OW-1-1-2']);
    expect(d.levels[0].units[0].lessons[1]).toMatchObject({ ref: 'b', set: [] });
    expect(d.milestones).toEqual([{ kind: 'mid', after: 'u1' }]);
    // Không còn trường số buổi của lesson.
    expect(JSON.stringify(d)).not.toContain('sessions');
  });

  it('dữ liệu hỏng không ném lỗi', () => {
    expect(normalizeData('không phải JSON', 'X').levels[0].units).toEqual([]);
  });
});

describe('mã lesson', () => {
  it('tiền tố từ tên, bỏ dấu', () => {
    expect(codeFromName('Đọc hiểu nâng cao')).toBe('DHNC');
  });
  it('giữ mã đã có, điền mã trống, báo mã trùng', () => {
    const d = normalizeData({
      code: 'OW',
      levels: [
        {
          id: 'L1',
          name: 'Level 1',
          units: [{ id: 'u1', name: 'U1', lessons: [{ ref: 'a', code: 'X-1' }, { ref: 'b' }] }],
        },
      ],
    });
    expect(d.levels[0].units[0].lessons.map((k) => k.code)).toEqual(['X-1', 'OW-1-1-2']);
    expect(duplicateCode(d)).toBeNull();
    d.levels[0].units[0].lessons[1].code = 'X-1';
    expect(duplicateCode(d)).toBe('X-1');
  });
});

describe('API ↔ dạng lưu', () => {
  it('Unit phẳng gom vào Level theo levelId; set và mã đi theo lesson; một mục ở hai set chỉ một mã dòng bài', () => {
    const body = {
      code: 'OW',
      levels: [
        { id: 'L1', code: '', name: 'Level 1' },
        { id: 'L2', code: '', name: 'Level 2' },
      ],
      units: [
        {
          id: 'u1',
          name: 'U1',
          levelId: 'L1',
          quota: 6,
          lessons: ['a'],
          sets: [[{ ref: 'shared', kind: 'pointer' }]],
        },
        {
          id: 'u2',
          name: 'U2',
          levelId: 'L2',
          quota: null,
          lessons: ['b'],
          sets: [
            [
              { ref: 'shared', kind: 'pointer' },
              { ref: 'own1', kind: 'own' },
            ],
          ],
        },
      ],
      milestones: [],
    };
    const d = fromApi(body, 'Oxford World', null);
    expect(d.levels.map((l) => l.units.map((u) => u.id))).toEqual([['u1'], ['u2']]);
    expect(d.levels[0].units[0].quota).toBe(6);
    expect(d.levels[1].units[0].lessons[0].code).toBe('OW-2-1-1');
    expect(allRefs(d).filter((r) => r === 'shared')).toHaveLength(1);
    const api = toApi(d);
    expect(api.units[1].sets[0]).toEqual([
      { ref: 'shared', kind: 'pointer' },
      { ref: 'own1', kind: 'own' },
    ]);
    expect(api.units.every((u) => u.counts.every((n) => n === 1))).toBe(true);
    // Đọc lại từ dạng API cho cùng dữ liệu.
    expect(fromApi(api, 'Oxford World', d)).toEqual(d);
  });
});

describe('mục tiêu, nội dung, hoạt động của lesson', () => {
  const body = {
    units: [{ id: 'u1', name: 'Unit 1', lessons: ['a', 'b'] }],
  };
  it('lưu khi có, bỏ khi trống; app cũ gửi thiếu thì giữ', () => {
    const d = fromApi(
      {
        units: [
          {
            ...body.units[0],
            infos: [{ objective: 'Chào hỏi', content: '', activities: '' }, null],
          },
        ],
      },
      'GT',
      null,
    );
    expect(toApi(d).units[0].infos).toEqual([
      { objective: 'Chào hỏi', content: '', activities: '' },
      null,
    ]);
    expect(toApi(fromApi(body, 'GT', d)).units[0].infos?.[0]?.objective).toBe('Chào hỏi');
    expect(toApi(fromApi(body, 'GT', null)).units[0]).not.toHaveProperty('infos');
  });
});

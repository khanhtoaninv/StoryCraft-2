// Mốc 11 đợt 7: vòng đời bài trong Kho bài (SPEC §11.3): Hoàn thành, Mở khóa, Bản mới.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { markDone, nextRev, unlockDone } from './courseLife';
import type { Course } from './types';
import { validateCourse } from './validate';

const SAMPLE: Course = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

describe('vòng đời bài', () => {
  it('Hoàn thành ghi doneAt; Mở khóa về nháp; dữ liệu vẫn hợp lệ', () => {
    const d = markDone({ ...SAMPLE, status: 'draft' }, 123);
    expect(d).toMatchObject({ status: 'done', doneAt: 123 });
    expect(validateCourse(d).ok).toBe(true);
    const u = unlockDone(d);
    expect(u).toMatchObject({ status: 'draft', doneAt: null });
    expect(validateCourse(u).ok).toBe(true);
  });
  it('Bản mới: id mới, rev + 1, from = bản trước, nháp; bản cũ không đổi', () => {
    const old = markDone({ ...SAMPLE, rev: 3 }, 1);
    const n = nextRev(old, 'c_moi');
    expect(n).toMatchObject({ id: 'c_moi', rev: 4, from: old.id, status: 'draft', doneAt: null });
    expect(old).toMatchObject({ status: 'done', rev: 3 });
    expect(n.scenes).not.toBe(old.scenes);
    expect(validateCourse(n).ok).toBe(true);
  });
});

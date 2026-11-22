// Mốc 10 đợt 25 (SPEC §7.5): "Cho cuộn khi dạy" là khóa tùy chọn của layer; không đổi formatVersion.
import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { validateCourse } from './validate';
import type { Course } from './types';

describe('đợt 25: layer.scroll', () => {
  it('khóa `scroll` hợp lệ ở layer Task; vắng mặt = tắt', () => {
    const c = structuredClone(sample) as unknown as Course;
    const task = c.scenes[0].slides[0].layers.find((l) => l.kind === 'task')!;
    expect(task.scroll).toBeUndefined();
    task.scroll = true;
    expect(validateCourse(c)).toMatchObject({ ok: true });
  });
});

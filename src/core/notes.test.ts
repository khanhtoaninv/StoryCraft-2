// Mốc 7 · đợt 7.5 · kho Take note (SPEC §6.12): khóa theo tài khoản + course + layer bài học, nằm
// ngoài tệp course.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { exportCourseJson } from './io';
import { LOCAL_ACCOUNT, MemoryNoteStorage, MemoryStorage } from './storage';
import type { Course } from './types';

const sample = (): Course => JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));
const key = (over: Partial<{ account: string; courseId: string; lessonId: string }> = {}) => ({
  account: LOCAL_ACCOUNT,
  courseId: 'c_demo',
  lessonId: 'ly_lesson',
  ...over,
});

describe('Take note: kho riêng theo tài khoản', () => {
  it('1. Lưu rồi đọc lại; chưa có thì rỗng; lưu rỗng thì xóa', async () => {
    const notes = new MemoryNoteStorage();
    expect(await notes.load(key())).toBe('');
    await notes.save(key(), '<p>Nhớ mang tranh con voi</p>');
    expect(await notes.load(key())).toBe('<p>Nhớ mang tranh con voi</p>');
    await notes.save(key(), '');
    expect(await notes.load(key())).toBe('');
  });

  it('2. Hai tài khoản, hai course, hai bài học không lẫn nhau', async () => {
    const notes = new MemoryNoteStorage();
    await notes.save(key(), '<p>của tôi</p>');
    await notes.save(key({ account: 'gv2' }), '<p>của giáo viên 2</p>');
    expect(await notes.load(key())).toBe('<p>của tôi</p>');
    expect(await notes.load(key({ account: 'gv2' }))).toBe('<p>của giáo viên 2</p>');
    // Bản sao course có id mới: Take note không đi theo.
    expect(await notes.load(key({ courseId: 'c_copy' }))).toBe('');
    expect(await notes.load(key({ lessonId: 'ly_lesson2' }))).toBe('');
    // Khóa ghép không nhập nhằng khi id có dấu phân cách.
    await notes.save(key({ account: 'a|b', courseId: 'c' }), '<p>x</p>');
    expect(await notes.load(key({ account: 'a', courseId: 'b|c' }))).toBe('');
  });

  it('3. Take note không nằm trong course: tệp xuất và kho course không chứa', async () => {
    const notes = new MemoryNoteStorage();
    const courses = new MemoryStorage();
    const c = sample();
    await courses.save(c);
    await notes.save(key({ courseId: c.id }), '<p>GHI-CHU-RIENG</p>');
    expect(exportCourseJson(c)).not.toContain('GHI-CHU-RIENG');
    expect(JSON.stringify(await courses.load(c.id))).not.toContain('GHI-CHU-RIENG');
  });

  it('4. Kho bộ nhớ báo không bền (ghi chú mất khi tải lại)', () => {
    expect(new MemoryNoteStorage().persistent).toBe(false);
  });
});

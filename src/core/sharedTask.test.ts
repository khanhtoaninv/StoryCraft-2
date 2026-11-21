// Mốc 10 đợt 9–10: ký hiệu số / icon, Task chung, liên kết theo vai trò, tách câu (kế hoạch mục 4.1–4.3).
import { describe, expect, it } from 'vitest';
import { newCourse, newLesson, newTask } from './courseOps';
import {
  effectiveMode,
  evidenceLinks,
  keywordsOf,
  linkRole,
  matchSentence,
  paragraphLabel,
  sentencesOf,
  sharedFor,
  taskMarks,
  withEvidence,
  withKeywords,
  withRole,
} from './sharedTask';
import type { Layer, TaskData } from './types';
import { DEFAULT_THEME } from '../lecture/theme';

const t = (id: string, task?: TaskData): Layer => ({
  id,
  name: id,
  base: false,
  kind: 'task',
  parent: 'les',
  objects: [],
  ...(task ? { task } : {}),
});

describe('ký hiệu Task (đợt 9)', () => {
  it('số tự đánh chỉ đếm Task loại số: chèn Task icon không làm lệch số', () => {
    const marks = taskMarks([
      t('a', { mark: { kind: 'icon', icon: 'warmup' } }),
      t('b'),
      t('c', { mark: { kind: 'icon', icon: 'predict' } }),
      t('d'),
      t('e', { mark: { kind: 'icon', icon: 'recap' } }),
    ]);
    expect(marks.map((m) => (m.kind === 'num' ? m.n : m.label))).toEqual([
      'Warm up',
      1,
      'Predict',
      2,
      'Recap',
    ]);
  });
  it('số tay đặt lại bộ đếm; Task chung không ký hiệu là icon sách kèm vai trò', () => {
    const marks = taskMarks([
      t('s', { shared: { mode: 'pin', role: 'reading' } }),
      t('a', { mark: { kind: 'num', n: 3 } }),
      t('b'),
      t('c', { shared: { mode: 'float' }, mark: { kind: 'num', n: 1 } }),
      t('d'),
    ]);
    expect(marks[0]).toEqual({ kind: 'icon', icon: 'book', label: 'Bài đọc' });
    expect(marks.slice(1).map((m) => (m.kind === 'num' ? m.n : null))).toEqual([3, 4, 1, 2]);
  });
  it('Task cũ không có mark: số như trước (1, 2, 3)', () => {
    expect(taskMarks([t('a'), t('b'), t('c')]).map((m) => m.kind === 'num' && m.n)).toEqual([
      1, 2, 3,
    ]);
  });
});

describe('Task chung và liên kết (đợt 9–10)', () => {
  it('Ghim cạnh trên khung dọc thành Khung nổi (T12)', () => {
    expect(effectiveMode('pin', { w: 1920, h: 1080 })).toBe('pin');
    expect(effectiveMode('pin', { w: 1080, h: 1920 })).toBe('float');
    expect(effectiveMode('replace', { w: 1080, h: 1920 })).toBe('replace');
  });

  it('liên kết: vai trò, bằng chứng, từ khóa ghi trong `links` (không đổi schema)', () => {
    let links = withRole(undefined, 'reading');
    links = withEvidence(links, 'qz:q1', ['txt#0', 'txt#2']);
    links = withEvidence(links, 'qz:q2', ['txt']);
    const task = t('a', { links });
    expect(linkRole(task)).toBe('reading');
    expect(evidenceLinks(task).map((l) => l.q)).toEqual(['qz:q1', 'qz:q2']);
    expect(evidenceLinks(t('b', { links: withEvidence(links, 'qz:q1', []) }))).toHaveLength(1);
    expect(withRole(links, null).some((l) => l.q === '@role')).toBe(false);
    const sh = t('s', { links: withKeywords(undefined, ['bamboo', ' bamboo ', '', 'forest']) });
    expect(keywordsOf(sh)).toEqual(['bamboo', 'forest']);
  });

  it('Task trỏ Task chung theo vai trò, không theo id (T8): sang bài khác tự gắn vào Task chung cùng vai trò', () => {
    const course = newCourse('x', '16:9', DEFAULT_THEME);
    const slide = course.scenes[0].slides[0];
    const les = { ...newLesson(course.frame), id: 'les' };
    const mk = (id: string, task: TaskData) => ({
      ...newTask(les, course.frame, id),
      id,
      task,
    });
    const reading = mk('r', { shared: { mode: 'pin', role: 'reading' } });
    const listening = mk('l', { shared: { mode: 'float', role: 'listening' } });
    const q = mk('q', { links: withRole(undefined, 'listening') });
    slide.layers.push(les, reading, listening, q);
    expect(sharedFor(slide, q)?.id).toBe('l');
    // Không đặt vai trò: Task chung chứa đích bằng chứng, rồi Task chung đầu tiên.
    const q2 = mk('q2', { links: withEvidence(undefined, 'x', [`${listening.objects[1].id}#0`]) });
    slide.layers.push(q2);
    expect(sharedFor(slide, q2)?.id).toBe('l');
    const q3 = mk('q3', {});
    slide.layers.push(q3);
    expect(sharedFor(slide, q3)?.id).toBe('r');
    // Vai trò chưa có trong bài: không gắn (Panel báo và cho tạo Task chung trống).
    const q4 = mk('q4', { links: withRole(undefined, 'grammar') });
    expect(sharedFor(slide, q4)).toBeNull();
  });
});

describe('câu và đoạn (đợt 10)', () => {
  it('tách câu ở . ? ! và xuống dòng', () => {
    expect(sentencesOf('Pandas eat bamboo. They sleep a lot! Do they?\nB New line')).toEqual([
      'Pandas eat bamboo.',
      'They sleep a lot!',
      'Do they?',
      'B New line',
    ]);
    expect(sentencesOf('')).toEqual([]);
  });
  it('nhãn đoạn: "A Giant…", "B.", "Paragraph C"; "A cat…" là mạo từ', () => {
    expect(paragraphLabel('A Giant pandas live…')).toBe('A');
    expect(paragraphLabel('B. Pandas eat bamboo')).toBe('B');
    expect(paragraphLabel('Paragraph C is short')).toBe('C');
    expect(paragraphLabel('A cat is sleeping.')).toBeNull();
    expect(paragraphLabel('I like it.')).toBeNull();
  });
  it('dòng Script khớp câu trong bài theo từ trùng', () => {
    const s = ['Giant pandas live in China.', 'Pandas eat bamboo every day.'];
    expect(matchSentence('pandas eat bamboo every day', s)).toBe(1);
    expect(matchSentence('something else entirely', s)).toBe(-1);
  });
});

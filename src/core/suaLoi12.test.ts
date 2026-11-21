// Mốc 10 đợt 9 (0.10.12): logic của các mục sửa theo kế hoạch kiểm tay mốc 10.
// D6-03 cỡ ảnh thật; D7-10 màn nhận đối tượng mới, khối "Thêm"; trang câu hỏi; thùng rác tài nguyên.
import { describe, expect, it } from 'vitest';
import { quizPages, quizStep, startQuiz, type QuizData } from '../lecture/card/quiz';
import { findSameAsset } from './assetHash';
import { daysLeft, expiredAssets, trashedAssets, unusedAssets } from './assetUsage';
import { newCourse, newLesson, newTask, rootBlockOf } from './courseOps';
import {
  addExtraBlocks,
  blockInsertHost,
  imgSizeNow,
  initBlocks,
  liveBlocks,
  setImgSize,
  setTaskLayout,
} from './taskBlocks';
import { rootPanes } from './taskLayout';
import type { Layer, Obj } from './types';
import { DEFAULT_THEME } from '../lecture/theme';

const FRAME = { ratio: '16:9', w: 1920, h: 1080 } as const;
const mk = (type: Obj['type'], name: string, parent: string, order: number): Obj => ({
  id: `o_${name}`,
  type,
  name,
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  parent,
  order,
  sizing: { w: 'fill', h: 'fill' },
});
function pictureTask(first = 'left'): Layer {
  const task = newTask(newLesson(FRAME), FRAME, 'T');
  const root = rootBlockOf(task)!;
  const [, title] = task.objects;
  const img = mk('image', 'Ảnh', root.id, 1);
  const quiz = mk('quizCard', 'Quiz', root.id, 2);
  task.objects.push(img, quiz);
  initBlocks(
    task,
    [
      { obj: title.id, role: 'title' },
      { obj: img.id, role: 'image' },
      { obj: quiz.id, role: 'questions' },
    ],
    first,
  );
  return task;
}

describe('D6-03: Panel Cỡ ảnh theo cỡ thật', () => {
  it('đặt mức nào thì đọc ra mức đó; kéo tay chia vùng thì không khớp mức nào', () => {
    const t = pictureTask();
    expect(imgSizeNow(t)).toBe('M');
    setImgSize(t, 'L');
    expect(imgSizeNow(t)).toBe('L');
    // Kéo tay tay nắm chia vùng: trọng số khác các mức có sẵn.
    const panes = rootPanes(t)!;
    panes[0].sizing = { ...panes[0].sizing, grow: 7 };
    panes[1].sizing = { ...panes[1].sizing, grow: 3 };
    expect(imgSizeNow(t)).toBeNull();
    // Trọng số tỉ lệ đúng mức (6 : 9 = 4 : 6) vẫn là Vừa.
    panes[0].sizing = { ...panes[0].sizing, grow: 6 };
    panes[1].sizing = { ...panes[1].sizing, grow: 9 };
    expect(imgSizeNow(t)).toBe('M');
  });

  it('bố cục một màn: theo chiều cao ảnh', () => {
    const t = pictureTask('top');
    setImgSize(t, 'S');
    expect(imgSizeNow(t)).toBe('S');
    t.objects.find((o) => o.name === 'Ảnh')!.h = 500;
    expect(imgSizeNow(t)).toBeNull();
  });
});

describe('D7-10: đối tượng mới vào Task có khối', () => {
  it('màn nhận là màn có khối câu hỏi / Thêm, không phải Block gốc; ghi thành khối "Thêm"', () => {
    const t = pictureTask('left');
    const host = blockInsertHost(t)!;
    const panes = rootPanes(t)!;
    expect(host.id).toBe(panes[1].id);
    const text = mk('text', 'Mới', host.id, 9);
    t.objects.push(text);
    addExtraBlocks(t, [text.id]);
    expect(liveBlocks(t).find((b) => b.obj.id === text.id)?.role).toBe('extra');
    // Đổi bố cục vẫn giữ đối tượng (khối không mất).
    setTaskLayout(t, 'top');
    expect(t.objects.find((o) => o.id === text.id)?.hidden).toBeFalsy();
  });

  it('Task không có khối: không có màn riêng', () => {
    const t = newTask(newLesson(FRAME), FRAME, 'T');
    expect(blockInsertHost(t)).toBeNull();
  });
});

describe('Trang câu hỏi', () => {
  const quiz = (n: number, breaks: number[] = []): QuizData =>
    ({
      form: 'choice',
      preset: 'choice-abcd',
      questions: Array.from({ length: n }, (_, i) => ({
        id: `q${i}`,
        kind: 'one',
        prompt: `Câu ${i + 1}`,
        options: [
          { id: 'a', text: 'a' },
          { id: 'b', text: 'b' },
        ],
        answer: ['a'],
        ...(breaks.includes(i) ? { pageBreak: true } : {}),
      })),
    }) as unknown as QuizData;

  it('một câu một trang, cùng một trang, ngắt tay, tự ngắt theo số câu đo được', () => {
    expect(quizPages(quiz(3), 'one')).toEqual([[0], [1], [2]]);
    expect(quizPages(quiz(3), 'all')).toEqual([[0, 1, 2]]);
    expect(quizPages(quiz(5, [2, 4]), 'manual')).toEqual([[0, 1], [2, 3], [4]]);
    expect(quizPages(quiz(5), 'auto')).toEqual([[0, 1, 2, 3, 4]]);
    expect(quizPages(quiz(5), 'auto', 2)).toEqual([[0, 1], [2, 3], [4]]);
  });

  it('Submit một trang chỉ chấm các câu của trang đó', () => {
    const q = quiz(3);
    let run = startQuiz(q, () => 0.5);
    for (const id of ['q0', 'q1', 'q2'])
      run = quizStep(q, run, { t: 'set', q: id, resp: ['a'] }).run;
    run = quizStep(q, run, { t: 'submit', ids: ['q0', 'q1'] }).run;
    expect([run.qs.q0.done, run.qs.q1.done, run.qs.q2.done]).toEqual([true, true, false]);
  });
});

describe('Thùng rác tài nguyên', () => {
  const DAY = 24 * 60 * 60 * 1000;
  it('tài nguyên trong thùng rác: không tính là "không dùng", không được dùng lại khi trùng; quá 30 ngày thì hết hạn', () => {
    const c = newCourse('K', '16:9', DEFAULT_THEME);
    const now = Date.UTC(2026, 10, 20);
    c.library.a1 = { name: 'a.png', type: 'image', src: 'data:image/png;base64,YQ==', hash: 'h1' };
    c.library.a2 = { ...c.library.a1, name: 'b.png', hash: 'h2', trashed: now - 31 * DAY };
    c.library.a3 = { ...c.library.a1, name: 'c.png', hash: 'h3', trashed: now - 2 * DAY };
    expect(unusedAssets(c).sort()).toEqual(['a1']);
    expect(trashedAssets(c)).toEqual(['a3', 'a2']);
    expect(expiredAssets(c, now)).toEqual(['a2']);
    expect(daysLeft(c.library.a3, now)).toBe(28);
    expect(findSameAsset(c.library, 'h3')).toBeNull();
    expect(findSameAsset(c.library, 'h1')).toBe('a1');
  });
});

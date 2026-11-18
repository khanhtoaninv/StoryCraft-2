// Bài của buổi thử (mốc 8 đợt 4): một slide, một câu FreeQuiz Chọn một. Dựng bằng mã, id cố định
// để máy giáo viên và máy học sinh khớp nhau (máy chủ chỉ biết id bài và rev).
import { makeObject, newCourse } from '../core/courseOps';
import type { Course, Obj } from '../core/types';
import { DEFAULT_THEME } from '../lecture/theme';
import { THU_COURSE } from '../../server/src/thuConst';

/** Ba đáp án của câu: id đối tượng → chữ hiện. Đáp án đúng: `thu_a`. */
export const THU_OPTIONS: { id: string; text: string }[] = [
  { id: 'thu_a', text: 'Meo meo' },
  { id: 'thu_b', text: 'Gâu gâu' },
  { id: 'thu_c', text: 'Ò ó o' },
];
export const THU_QUIZ = { obj: 'thu_fq', q: 'q1' } as const;

export function thuCourse(): Course {
  const c = newCourse('Bài thử · Chọn một', '16:9', DEFAULT_THEME);
  c.id = THU_COURSE.id;
  c.rev = THU_COURSE.rev;
  const sc = c.scenes[0];
  sc.id = 'thu_sc';
  const sl = sc.slides[0];
  sl.id = 'thu_sl';
  const base = sl.layers[0];
  base.id = 'thu_base';
  const text = (id: string, s: string, cx: number, cy: number): Obj => ({
    ...makeObject('text', c.frame, cx, cy),
    id,
    name: s,
    text: s,
  });
  base.objects.push(
    text('thu_hoi', 'Con mèo kêu thế nào?', 960, 220),
    ...THU_OPTIONS.map((o, i) => text(o.id, o.text, 400 + i * 560, 560)),
    {
      id: THU_QUIZ.obj,
      type: 'freequiz',
      name: 'Câu hỏi',
      x: 1560,
      y: 940,
      w: 300,
      h: 70,
      rot: 0,
      config: {
        submit: 'question',
        questions: [
          {
            id: THU_QUIZ.q,
            kind: 'pickOne',
            tries: 3,
            options: THU_OPTIONS.map((o) => ({ obj: o.id })),
            correct: [0],
          },
        ],
      },
    } as Obj,
  );
  return c;
}

/** Chữ của đáp án theo `resp` của sự kiện (`["<id đối tượng>"]`). */
export const optionText = (resp: unknown) => {
  const id = Array.isArray(resp) ? resp[0] : null;
  return THU_OPTIONS.find((o) => o.id === id)?.text ?? null;
};

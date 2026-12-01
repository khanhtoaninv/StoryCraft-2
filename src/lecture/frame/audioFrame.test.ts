// Khung Audio (SPEC §11.7): course tạm hợp lệ; mặc định chỉ thanh phát (kèm ảnh); lệnh menu và bố cục.
import { describe, expect, it } from 'vitest';
import { validateCourse } from '../../core/validate';
import { migrateCourse } from '../../core/migrate';
import type { Layer } from '../../core/types';
import { DEFAULT_THEME } from '../theme';
import { AUDIO_FRAME, AUDIO_IDS, audioCourse, INITIAL, type AudioState } from './audioFrame';

const full = () =>
  audioCourse(
    {
      id: 'it_abc',
      title: 'Bài <nghe> & đọc',
      audioUrl: '/a.mp3',
      imageUrl: '/a.png',
      data: {
        v: 1,
        image: { hash: 'a'.repeat(64), name: 'a.png', mime: 'image/png', size: 1 },
        script: { lines: [{ t0: 0, t1: 2, html: 'Hello' }] },
        quiz: [
          { id: 'q_1', q: 'A?', options: ['1', '2', '3', '4'], answer: 1 },
          { id: 'q_2', q: 'B?', options: ['1', '2', '3', '4'], answer: 0 },
        ],
      },
    },
    DEFAULT_THEME,
  );
const bare = () =>
  audioCourse({ id: 'it_b', title: 'Chỉ âm', audioUrl: '/a.mp3', data: { v: 1 } }, DEFAULT_THEME);
const base = (c: ReturnType<typeof full>) => c.scenes[0].slides[0].layers[0];
const ids = (l: Layer) => l.objects.map((o) => o.id).sort();
const view = (l: Layer, s: AudioState, narrow = false) => AUDIO_FRAME.layer(full(), l, s, narrow);
const run = (l: Layer, s: AudioState, ...cmds: string[]) =>
  cmds.reduce((x, id) => AUDIO_FRAME.run(l, x, id, false).state, s);
const box = (l: Layer, id: string) => l.objects.find((o) => o.id === id)!;

describe('course tạm của Audio', () => {
  it('hợp lệ với schema, không đổi khi lưu / đọc lại; mục chỉ có tệp âm cũng chạy', () => {
    for (const c of [full(), bare()]) {
      const v = validateCourse(c);
      expect(v.ok ? [] : v.errors).toEqual([]);
    }
    expect(full().id).toBe('it_abc');
    expect(ids(base(bare()))).toEqual([AUDIO_IDS.bar]);
    expect(AUDIO_FRAME.empty(base(bare()), INITIAL, false)).toBe(true);
    expect(migrateCourse({ formatVersion: 10 })).toEqual({ formatVersion: 14 });
  });
  it('mặc định: chỉ thanh phát và ảnh, một trang; ảnh 4:3 giữa khung dài; câu hỏi Từng câu', () => {
    const l = view(base(full()), INITIAL);
    expect(ids(l)).toEqual([AUDIO_IDS.bar, AUDIO_IDS.image].sort());
    // Cột 908 giữa khung 1840, lề trong 24; ảnh rộng 860, giữa khung theo chiều cao.
    expect(box(l, AUDIO_IDS.image)).toMatchObject({ x: 530, y: 229, w: 860, h: 645 });
    expect(AUDIO_FRAME.panels!(base(full()), INITIAL, false)).toEqual([
      { x: 40, y: 142, w: 1840, h: 818 },
    ]);
    expect(AUDIO_FRAME.pages(base(full()), INITIAL, false)).toEqual({ page: 0, count: 1 });
    expect(INITIAL.oneByOne).toBe(true);
    expect(
      AUDIO_FRAME.commands(base(full()), INITIAL, false)
        .filter((c) => c.group === 'qmode')
        .map((c) => c.id),
    ).toEqual(['one', 'all']);
  });
  it('lệnh chưa dùng được thì mờ', () => {
    const off = AUDIO_FRAME.commands(base(bare()), INITIAL, false)
      .filter((c) => c.disabled)
      .map((c) => c.id);
    for (const id of ['script', 'quiz', 'split', 'reveal', 'retry', 'smaller', 'bigger'])
      expect(off).toContain(id);
  });
  it('Lần lượt: trang nghe rồi trang quiz; Chung màn: trái nghe, phải quiz; màn hẹp về Lần lượt', () => {
    const layer = base(full());
    let s = run(layer, INITIAL, 'script', 'quiz');
    expect(AUDIO_FRAME.pages(layer, s, false)).toEqual({ page: 1, count: 2 });
    expect(ids(view(layer, s))).toContain(AUDIO_IDS.quiz);
    expect(ids(view(layer, s))).not.toContain(AUDIO_IDS.script);
    s = AUDIO_FRAME.goPage(s, 0);
    expect(ids(view(layer, s))).toContain(AUDIO_IDS.script);
    expect(ids(view(layer, s))).not.toContain(AUDIO_IDS.quiz);
    // Một màn: nội dung nằm trong cột giữa khung dài.
    expect(box(view(layer, s), AUDIO_IDS.script)).toMatchObject({ x: 530, w: 860 });
    s = run(layer, s, 'split');
    const l = view(layer, s);
    expect(box(l, AUDIO_IDS.script)).toMatchObject({ x: 64, w: 860 });
    expect(box(l, AUDIO_IDS.quiz)).toMatchObject({ x: 972, w: 908 });
    // Chung màn: hai khung 908 cách 24 (khung quiz tự vẽ nền).
    expect(AUDIO_FRAME.panels!(layer, s, false)).toEqual([{ x: 40, y: 142, w: 908, h: 818 }]);
    // Trang quiz ở Lần lượt: chỉ có khung quiz.
    expect(AUDIO_FRAME.panels!(layer, run(layer, INITIAL, 'quiz'), false)).toEqual([]);
    expect(AUDIO_FRAME.pages(layer, s, false).count).toBe(1);
    expect(AUDIO_FRAME.pages(layer, s, true).count).toBe(2);
    expect(AUDIO_FRAME.commands(layer, s, true).find((c) => c.id === 'split')!.disabled).toBe(true);
    // Mọi đối tượng nằm trong khung.
    for (const o of l.objects) {
      expect(o.x).toBeGreaterThanOrEqual(0);
      expect(o.x + o.w).toBeLessThanOrEqual(1920);
      expect(o.y + o.h).toBeLessThanOrEqual(1080);
    }
  });
  it('ảnh có chữ đi kèm cao tối đa 400, chữ ở dưới trong cùng khung, mang tâm đã chọn', () => {
    const crop = { x: 20, y: 30, zoom: 1.5 };
    const course = audioCourse(
      {
        id: 'it_w',
        title: 'Rộng',
        audioUrl: '/a.mp3',
        imageUrl: '/a.png',
        data: {
          v: 1,
          image: {
            hash: 'a'.repeat(64),
            name: 'a.png',
            mime: 'image/png',
            size: 1,
            fit: 'wide',
            crop,
          },
          script: { lines: [{ t0: 0, t1: 2, html: 'Hello' }] },
        },
      },
      DEFAULT_THEME,
    );
    expect(validateCourse(course).ok).toBe(true);
    const layer = base(course);
    const l = AUDIO_FRAME.layer(course, layer, run(layer, INITIAL, 'script'), false);
    expect(box(l, AUDIO_IDS.image)).toMatchObject({ x: 530, y: 166, w: 860, h: 400 });
    expect(box(l, AUDIO_IDS.script)).toMatchObject({ x: 530, y: 582, w: 860, h: 362 });
    expect(AUDIO_FRAME.picture(l)).toMatchObject({ id: AUDIO_IDS.image, w: 860, h: 400 });
    expect(box(l, AUDIO_IDS.image).img?.items?.[0].crop).toEqual(crop);
  });
  it('ảnh ở trên script; thanh phát ở hàng chân, chừa chỗ cho nút chuyển trang', () => {
    const layer = base(full());
    const s = run(layer, INITIAL, 'script');
    const l = view(layer, s);
    const img = box(l, AUDIO_IDS.image);
    expect(box(l, AUDIO_IDS.script).y).toBeGreaterThanOrEqual(img.y + img.h);
    const two = view(layer, run(layer, s, 'quiz'));
    expect(box(two, AUDIO_IDS.bar).w).toBeLessThan(box(l, AUDIO_IDS.bar).w);
    expect(box(two, AUDIO_IDS.bar).y).toBe(box(l, AUDIO_IDS.bar).y);
  });
  it('script không có ngoặc thì lệnh "Hiện chữ" mờ; có ngoặc thì mở tất cả, che lại', () => {
    const off = AUDIO_FRAME.commands(base(full()), INITIAL, false).find((c) => c.id === 'mask')!;
    expect(off.disabled).toBe(true);
    const marked = base(
      audioCourse(
        {
          id: 'it_m',
          title: 'Che',
          audioUrl: '/a.mp3',
          data: { v: 1, script: { lines: [{ t0: 0, t1: 1, html: 'a [cat]' }] } },
        },
        DEFAULT_THEME,
      ),
    );
    let s = AUDIO_FRAME.openMask(INITIAL, '0:0');
    expect(AUDIO_FRAME.mask(s)).toEqual({ all: false, opened: ['0:0'] });
    s = run(marked, s, 'mask');
    expect(AUDIO_FRAME.mask(s)).toEqual({ all: true, opened: [] });
    expect(AUDIO_FRAME.mask(run(marked, s, 'mask')).all).toBe(false);
  });
  it('Tất cả / Từng câu, Hiện đáp án, Làm lại, cỡ chữ 70–200 %', () => {
    const layer = base(full());
    const s = run(layer, INITIAL, 'quiz', 'one', 'reveal');
    expect(box(view(layer, s), AUDIO_IDS.quiz).quiz).toMatchObject({ pages: 'one' });
    expect(AUDIO_FRAME.reveal(s)).toEqual([AUDIO_IDS.quiz]);
    expect(AUDIO_FRAME.run(layer, s, 'retry', false)).toMatchObject({
      resetQuiz: AUDIO_IDS.quiz,
      state: { reveal: false },
    });
    expect(run(layer, s, ...Array<string>(20).fill('bigger')).zoom).toBe(200);
    expect(run(layer, s, ...Array<string>(20).fill('smaller')).zoom).toBe(70);
    expect(run(layer, s, 'bigger', 'normal').zoom).toBe(100);
    // Tắt quiz thì thôi hiện đáp án.
    expect(AUDIO_FRAME.reveal(run(layer, s, 'quiz'))).toEqual([]);
  });
});

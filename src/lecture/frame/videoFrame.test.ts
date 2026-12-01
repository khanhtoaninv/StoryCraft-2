// Khung Video (SPEC §11.7, §11.8): course tạm hợp lệ, vị trí video theo bố cục, "Từng câu" mặc định.
import { describe, expect, it } from 'vitest';
import { migrateCourse } from '../../core/migrate';
import { validateCourse } from '../../core/validate';
import { DEFAULT_THEME } from '../theme';
import { VIDEO_FRAME, VIDEO_IDS, VIDEO_INITIAL, videoCourse, type VideoState } from './videoFrame';

const make = (ratio?: number) =>
  videoCourse(
    {
      id: 'it_v',
      title: 'Video',
      videoUrl: '/v.mp4',
      ratio,
      data: {
        v: 1,
        quizMode: 'separate',
        qtype: 'one',
        script: { lines: [{ t0: 0, t1: 2, html: 'Hello.' }] },
        quiz: [{ id: 'q_1', q: 'A?', options: ['1', '2'], answer: 1 }],
      },
    },
    DEFAULT_THEME,
  );
const layer = (c: ReturnType<typeof make>) => c.scenes[0].slides[0].layers[0];
const at = (s: Partial<VideoState>, ratio?: number) => {
  const c = make(ratio);
  const state = { ...VIDEO_INITIAL, ...s };
  const objs = VIDEO_FRAME.layer(c, layer(c), state, false).objects;
  const of = (id: string) => objs.find((o) => o.id === id)!;
  return { of, panels: VIDEO_FRAME.panels!(layer(c), state, false) };
};

describe('khung Video', () => {
  it('course tạm hợp lệ; nhận câu 2 đáp án; "Từng câu" mặc định', () => {
    const c = make();
    expect(validateCourse(migrateCourse(c))).toMatchObject({ ok: true });
    expect(layer(c).objects.some((o) => o.id === VIDEO_IDS.quiz)).toBe(true);
    expect(VIDEO_INITIAL.oneByOne).toBe(true);
  });
  it('chỉ video: khung dài, video cao hết khung và giữ tỉ lệ', () => {
    const r = at({});
    expect(r.panels).toEqual([{ x: 40, y: 142, w: 1840, h: 818 }]);
    expect(r.of(VIDEO_IDS.video)).toMatchObject({ y: 166, h: 770 });
    expect(at({}, 9 / 16).of(VIDEO_IDS.video)).toMatchObject({ h: 770, w: 433 });
  });
  it('video và script: video 860 × 484 ở cột giữa, script dưới', () => {
    const r = at({ script: true });
    expect(r.of(VIDEO_IDS.video)).toMatchObject({ x: 530, y: 166, w: 860, h: 484 });
    expect(r.of(VIDEO_IDS.script)).toMatchObject({ x: 530, w: 860, y: 666 });
  });
  it('Chung màn: hai khung 908; trang quiz của Lần lượt dùng khung dài', () => {
    const split = at({ quiz: true, split: true, script: true });
    expect(split.panels).toEqual([{ x: 40, y: 142, w: 908, h: 818 }]);
    expect(split.of(VIDEO_IDS.video)).toMatchObject({ x: 64, w: 860 });
    expect(split.of(VIDEO_IDS.quiz)).toMatchObject({ x: 972, w: 908 });
    const page = at({ quiz: true, page: 1 });
    expect(page.of(VIDEO_IDS.quiz)).toMatchObject({ x: 40, w: 1840 });
    expect(page.panels).toEqual([]);
  });
});

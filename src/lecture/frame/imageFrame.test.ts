// Khung Ảnh (SPEC §11.7): course tạm hợp lệ, menu, đếm, khung nổi, Esc; phép thu phóng.
import { describe, expect, it } from 'vitest';
import type { ImageInteractive } from '../../core/imageKit';
import type { StoredImage } from '../../core/imageSet';
import { migrateCourse } from '../../core/migrate';
import { validateCourse } from '../../core/validate';
import { DEFAULT_THEME } from '../theme';
import {
  IMAGE_FRAME,
  IMAGE_IDS,
  IMAGE_INITIAL,
  imageCourse,
  pinCardId,
  type ImageState,
  type ImageStageConfig,
} from './imageFrame';
import { fitSize, panBy, resetView, toPct, toScreen, zoomAt } from './pinView';
import type { QuizRuns } from './types';

const file = { hash: 'a'.repeat(64), name: 'v.mp4', mime: 'video/mp4', size: 1 };
const DATA: ImageInteractive = {
  v: 1,
  qtype: 'one',
  pins: [
    {
      id: 'i',
      kind: 'info',
      x: 10,
      y: 10,
      name: 'A',
      info: { title: 'T', content: 'C', media: { type: 'video', file } },
    },
    { id: 'q', kind: 'quiz', x: 20, y: 20, name: '' },
    { id: 'empty', kind: 'quiz', x: 30, y: 30, name: '' },
    { id: 'm', kind: 'map', x: 40, y: 40, name: 'M', map: { view: null } },
  ],
  quiz: [{ id: 'q1', pin: 'q', q: '?', options: ['a', 'b', 'c', 'd'], answer: 0 }],
};
const course = (data: StoredImage = DATA) =>
  imageCourse(
    { id: 'it_i', title: 'Ảnh', imageUrl: '/a.png', fileUrl: (f) => `/part/${f.hash}`, data },
    DEFAULT_THEME,
  );
const layer = () => course().scenes[0].slides[0].layers[0];
const run = (s: ImageState, ...ids: string[]) =>
  ids.reduce((x, id) => IMAGE_FRAME.run(layer(), x, id, false).state, s);
const config = (s: ImageState, runs: QuizRuns = {}) =>
  IMAGE_FRAME.layer(course(), layer(), s, false, runs).objects[0]
    .config as unknown as ImageStageConfig;

describe('course tạm của Ảnh', () => {
  it('hợp lệ với schema; mỗi icon Quiz có câu một thẻ ẩn; ảnh chưa có icon vẫn chạy', () => {
    for (const c of [course(), course({ v: 1, pins: [] })]) {
      const v = validateCourse(c);
      expect(v.ok ? [] : v.errors).toEqual([]);
    }
    expect(layer().objects.map((o) => o.id)).toEqual([IMAGE_IDS.stage, pinCardId('q')]);
    expect(IMAGE_FRAME.layer(course(), layer(), IMAGE_INITIAL, false).objects).toHaveLength(1);
    expect(migrateCourse({ formatVersion: 12 })).toEqual({ formatVersion: 14 });
  });
  it('mặc định ẩn tên; đã xem và quiz xong thì có dấu; "Làm lại" xóa dấu', () => {
    const s = IMAGE_INITIAL;
    const done = (x: ImageState, runs: QuizRuns = {}) =>
      config(x, runs)
        .pins!.filter((p) => p.done)
        .map((p) => p.id);
    expect(config(s)).toMatchObject({ names: false, at: 0 });
    expect(done(s)).toEqual([]);
    const seen = run(s, 'open:i', 'close', 'open:m', 'close');
    expect(done(seen)).toEqual(['i', 'm']);
    const runs = { [pinCardId('q')]: { qs: { q1: { done: true } } } } as unknown as QuizRuns;
    expect(done(seen, runs)).toEqual(['i', 'q', 'm']);
    expect(done(run(seen, 'retry'))).toEqual([]);
  });
  it('nhiều ảnh: menu đổi ảnh; thẻ ảnh chưa có tệp không hiện', () => {
    const png = { hash: 'b'.repeat(64), name: 'b.png', mime: 'image/png', size: 1 };
    const many = course({ v: 2, images: [{ pins: [] }, { file: png, pins: [] }, { pins: [] }] });
    const l = many.scenes[0].slides[0].layers[0];
    const ids = IMAGE_FRAME.commands(l, IMAGE_INITIAL, false).map((c) => c.id);
    expect(ids.filter((id) => id.startsWith('img:'))).toEqual(['img:0', 'img:1']);
    expect(IMAGE_FRAME.run(l, IMAGE_INITIAL, 'img:1', false).state.at).toBe(1);
  });
  it('khung nổi theo loại; Esc lùi từng lớp', () => {
    expect(IMAGE_FRAME.popup!(layer(), run(IMAGE_INITIAL, 'open:q'))?.card.id).toBe(pinCardId('q'));
    expect(IMAGE_FRAME.pinPopup!(layer(), run(IMAGE_INITIAL, 'open:q'))).toBeNull();
    expect(IMAGE_FRAME.pinPopup!(layer(), run(IMAGE_INITIAL, 'open:empty'))?.kind).toBe('quiz');
    let s = run(IMAGE_INITIAL, 'open:i', 'mediaFull');
    s = IMAGE_FRAME.escape!(s)!;
    expect(s).toMatchObject({ open: 'i', mediaFull: false });
    s = IMAGE_FRAME.escape!(s)!;
    expect(s.open).toBeNull();
    expect(IMAGE_FRAME.escape!(s)).toBeNull();
  });
  it('lệnh chưa dùng được thì mờ; cỡ chữ 70–200 %', () => {
    const bare = course({ v: 1, pins: [] }).scenes[0].slides[0].layers[0];
    const off = IMAGE_FRAME.commands(bare, IMAGE_INITIAL, false)
      .filter((c) => c.disabled)
      .map((c) => c.id);
    for (const id of ['names', 'reveal', 'retry', 'fit', 'bigger']) expect(off).toContain(id);
    const big = Array<string>(20).fill('bigger');
    expect(run(IMAGE_INITIAL, ...big).zoom).toBe(200);
  });
});

describe('thu phóng ảnh', () => {
  const stage = { w: 800, h: 600 };
  it('100 % là ảnh vừa khung, tối đa 600 %', () => {
    expect(fitSize(stage, 2)).toEqual({ w: 800, h: 400 });
    expect(resetView(stage, 2)).toEqual({ s: 1, x: 0, y: 100 });
    expect(zoomAt(resetView(stage, 2), 100, 0, 0, stage, 2).s).toBe(6);
    expect(zoomAt(resetView(stage, 2), 0.1, 0, 0, stage, 2)).toEqual(resetView(stage, 2));
  });
  it('phóng quanh con trỏ giữ điểm dưới con trỏ; icon theo ảnh', () => {
    const base = fitSize(stage, 2);
    const before = resetView(stage, 2);
    const at = toPct(before, base, 200, 200);
    const after = zoomAt(before, 2, 200, 200, stage, 2);
    expect(toScreen(after, base, at.x, at.y)).toEqual({ x: 200, y: 200 });
  });
  it('kéo không mất ảnh khỏi khung', () => {
    const v = panBy(zoomAt(resetView(stage, 2), 2, 400, 300, stage, 2), 1e5, 1e5, stage, 2);
    expect(v.x).toBeLessThan(stage.w);
    expect(v.y).toBeLessThan(stage.h);
  });
});

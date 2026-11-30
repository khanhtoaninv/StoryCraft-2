// Khung Map tour (SPEC §11.7): course tạm hợp lệ, chuyến tham quan (tự đi, tạm dừng, đi tiếp, chờ quiz), đếm, Esc.
import { describe, expect, it } from 'vitest';
import type { MapTour } from '../../core/mapTourKit';
import { migrateCourse } from '../../core/migrate';
import { validateCourse } from '../../core/validate';
import { DEFAULT_THEME } from '../theme';
import {
  MAP_TOUR_FRAME,
  mapTourCourse,
  stopCardId,
  TOUR_IDS,
  TOUR_INITIAL,
  waitFor,
  type TourStageConfig,
  type TourState,
} from './mapTourFrame';
import type { QuizRuns } from './types';

const view = { lat: 21, lng: 105, zoom: 17, bearing: 0, pitch: 60 };
const stop = (id: string) => ({ id, name: id, pin: { lat: 21, lng: 105 }, view });
const DATA: MapTour = {
  v: 1,
  qtype: 'one',
  stops: [stop('a'), stop('b'), stop('c')],
  quiz: [{ id: 'q1', stop: 'b', q: '?', options: ['a', 'b', 'c', 'd'], answer: 0 }],
};
const course = (data: MapTour = DATA) =>
  mapTourCourse({ id: 'it_m', title: 'Tour', fileUrl: (f) => f.hash, data }, DEFAULT_THEME);
const layer = () => course().scenes[0].slides[0].layers[0];
const DONE = { [stopCardId('b')]: { qs: { q1: { done: true } } } } as unknown as QuizRuns;
const send = (s: TourState, id: string, runs: QuizRuns = {}) =>
  MAP_TOUR_FRAME.run(layer(), s, id, false, runs).state;
/** Máy quay tới nơi rồi đọc xong. */
const arrive = (s: TourState) => send(s, `arrive:${s.flight.seq}`);
const read = (s: TourState, runs: QuizRuns = {}) => send(s, `read:${s.flight.seq}`, runs);
const label = (s: TourState, id: string) =>
  MAP_TOUR_FRAME.commands(layer(), s, false).find((c) => c.id === id)!;

describe('course tạm của Map tour', () => {
  it('hợp lệ với schema; mỗi điểm có câu một thẻ ẩn; bài chưa có điểm vẫn chạy', () => {
    for (const c of [course(), course({ v: 1, stops: [] })]) {
      const v = validateCourse(c);
      expect(v.ok ? [] : v.errors).toEqual([]);
    }
    expect(layer().objects.map((o) => o.id)).toEqual([TOUR_IDS.stage, stopCardId('b')]);
    expect(MAP_TOUR_FRAME.layer(course(), layer(), TOUR_INITIAL, false).objects).toHaveLength(1);
    expect(migrateCourse({ formatVersion: 13 })).toEqual({ formatVersion: 14 });
    const config = layer().objects[0].config as unknown as TourStageConfig;
    // Chưa đặt Toàn cảnh thì dùng góc điểm 1.
    expect(config.overview).toEqual(view);
  });
});

describe('chuyến tham quan', () => {
  it('mặc định ở Toàn cảnh; "Đã xem" tính khi máy quay tới; đóng thẻ giữ vị trí', () => {
    let s = send(TOUR_INITIAL, 'next');
    expect(s).toMatchObject({ at: 0, card: true, flying: true, seen: [] });
    s = arrive(s);
    expect(s.seen).toEqual(['a']);
    s = send(s, 'close');
    expect(s).toMatchObject({ at: 0, card: false });
    expect(label(s, 'count').label).toBe('1 / 3');
    expect(MAP_TOUR_FRAME.subtitle!(layer(), s, DONE)).toBe('Đã xem 1/3 · Quiz 1/1');
  });

  it('tự tham quan: đọc xong đi tiếp, dừng ở điểm còn quiz, làm xong thì "Đi tiếp" sang điểm sau', () => {
    let s = send(TOUR_INITIAL, 'auto');
    expect(label(s, 'auto').label).toBe('Tạm dừng');
    s = read(arrive(s));
    expect(s).toMatchObject({ at: 1, auto: true });
    s = read(arrive(s));
    expect(s).toMatchObject({ at: 1, auto: false, notice: 1 });
    expect(label(s, 'auto').label).toBe('Đi tiếp');
    // Chưa làm quiz thì ở lại.
    expect(send(s, 'auto').at).toBe(1);
    expect(send(s, 'auto', DONE).at).toBe(2);
    // Hết điểm cuối thì dừng; "Đi tiếp" về điểm 1.
    const end = read(arrive(send(s, 'auto', DONE)));
    expect(end).toMatchObject({ at: 2, auto: false });
    expect(send(end, 'auto', DONE)).toMatchObject({ at: 0, auto: true });
  });

  it('tạm dừng lúc đang bay thì tới nơi không đi tiếp; thao tác tay làm dừng', () => {
    let s = send(send(TOUR_INITIAL, 'auto'), 'auto');
    s = read(arrive(s));
    expect(s).toMatchObject({ at: 0, auto: false });
    // Chưa đọc xong thì "Đi tiếp" ở lại.
    expect(send({ ...s, read: [] }, 'auto').at).toBe(0);
    for (const id of ['next', 'open:c', 'home', 'orbit', 'listen'])
      expect(send({ ...s, auto: true }, id).auto).toBe(false);
  });

  it('lượt cũ bị bỏ; Toàn cảnh giữ ✓, "Làm lại" xóa; 3D tắt thì mờ "Bay quanh"; Esc lùi từng lớp', () => {
    const s = arrive(send(TOUR_INITIAL, 'next'));
    expect(send(s, 'read:0')).toBe(s);
    expect(send(s, 'home')).toMatchObject({ at: -1, card: false, seen: ['a'] });
    expect(MAP_TOUR_FRAME.run(layer(), s, 'retry', false).resetQuiz).toEqual([stopCardId('b')]);
    expect(send(s, 'retry').seen).toEqual([]);
    expect(label(send(s, 'three'), 'orbit').disabled).toBe(true);
    const full = send(s, 'mediaFull');
    const back = MAP_TOUR_FRAME.escape!(full)!;
    expect(back).toMatchObject({ mediaFull: false, card: true });
    expect(MAP_TOUR_FRAME.escape!(MAP_TOUR_FRAME.escape!(back)!)).toBeNull();
    expect(waitFor(0)).toBe(5000);
  });
});

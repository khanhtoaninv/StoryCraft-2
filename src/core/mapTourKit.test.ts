// Map tour (SPEC §11.7): kiểm dữ liệu, giới hạn, quy đổi góc nhìn theo cỡ khung.
import { describe, expect, it } from 'vitest';
import {
  checkTour,
  fitZoom,
  MAX_STOPS,
  readTour,
  saveView,
  tourFiles,
  tourQuizPrompt,
  type MapTour,
} from './mapTourKit';
import { restyle } from './mapKit';

const view = { lat: 21.028, lng: 105.836, zoom: 17, bearing: 20, pitch: 60 };
const stop = (id: string) => ({ id, name: `Điểm ${id}`, pin: { lat: 21, lng: 105 }, view });
const q = (id: string, at: string, answer: number | number[] = 0) => ({
  id,
  stop: at,
  q: `Câu ${id}?`,
  options: ['a', 'b', 'c', 'd'],
  answer,
});
const ok = (v: unknown) => {
  const r = checkTour(v);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};
const error = (v: unknown) => {
  const r = checkTour(v);
  return r.ok ? '' : r.error;
};

describe('dữ liệu Map tour', () => {
  it('rỗng, hỏng thì coi như chưa có điểm; bỏ khóa lạ; tên trống lấy số điểm', () => {
    expect(readTour(null)).toEqual({ v: 1, stops: [] });
    expect(readTour('{')).toEqual({ v: 1, stops: [] });
    const got = ok({ v: 1, x: 1, stops: [{ ...stop('a'), name: ' ', extra: 1 }] });
    expect(got).toEqual({ v: 1, stops: [{ ...stop('a'), name: 'Điểm 1' }] });
  });

  it('giới hạn điểm, câu; câu phải thuộc điểm; "Chọn một" không nhận nhiều đáp án', () => {
    const many = Array.from({ length: MAX_STOPS + 1 }, (_, i) => stop(`s${i}`));
    expect(error({ v: 1, stops: many })).toContain('30');
    const quiz = Array.from({ length: 51 }, (_, i) => q(`q${i}`, 'a'));
    expect(error({ v: 1, stops: [stop('a')], quiz })).toContain('50');
    expect(error({ v: 1, stops: [stop('a')], quiz: [q('q', 'x')] })).toContain('không thuộc');
    expect(
      error({ v: 1, qtype: 'one', stops: [stop('a')], quiz: [q('q', 'a', [0, 1])] }),
    ).toContain('Chọn một');
    expect(ok({ v: 1, stops: [stop('a')], quiz: [q('q', 'a', [0, 1])] }).qtype).toBe('many');
  });

  it('góc, ghim sai bị từ chối; tệp của điểm được liệt kê', () => {
    expect(error({ v: 1, stops: [{ ...stop('a'), pin: { lat: 99, lng: 0 } }] })).toContain('ghim');
    expect(error({ v: 1, stops: [{ ...stop('a'), view: { lat: 0 } }] })).toContain('góc');
    const file = { hash: 'a'.repeat(64), name: 'a.png', mime: 'image/png', size: 1 };
    const data: MapTour = ok({
      v: 1,
      stops: [{ ...stop('a'), info: { title: '', content: '', media: { type: 'image', file } } }],
    });
    expect(tourFiles(data)).toEqual([{ ...file, kind: 'image' }]);
  });

  it('góc lưu theo khung 16:10 rộng 1000: khung to gấp đôi thì phóng thêm một mức', () => {
    expect(fitZoom(1000, 625)).toBe(0);
    expect(fitZoom(2000, 1250)).toBe(1);
    // Khung thấp hơn 16:10 tính theo chiều cao.
    expect(fitZoom(4000, 625)).toBe(0);
    const saved = saveView({ ...view, zoom: 18, lng: 465.836 }, 2000, 1250);
    expect(saved).toMatchObject({ zoom: 17, lng: 105.836 });
  });

  it('lời nhắc gợi ý lấy chữ của điểm; bản đồ 3D giữ khối nhà, bản đồ phẳng bỏ', () => {
    const p = tourQuizPrompt('Khuê Văn Các dựng năm 1805.', 3, 'easy', []);
    expect(p.user).toContain('1805');
    expect(p.system).toContain('map tour');
    const style = { sources: {}, layers: [{ id: 'b3d', type: 'fill-extrusion' }] };
    const ids = (buildings?: boolean) => restyle(style, { buildings }).layers.map((l) => l.id);
    expect(ids(true)).toContain('b3d');
    expect(ids()).not.toContain('b3d');
  });
});

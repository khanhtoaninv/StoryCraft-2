// Ảnh tương tác (SPEC §11.7): kiểm dữ liệu, giới hạn, âm không còn khớp, lời nhắc gợi ý câu hỏi; bản đồ.
import { describe, expect, it } from 'vitest';
import {
  audioState,
  checkImage,
  cleanContent,
  CONTENT_MAX,
  emptyPin,
  imageFiles,
  imageQuizPrompt,
  infoTexts,
  MAX_PINS,
  readImage,
  speechText,
  youtubeOf,
  type ImageInteractive,
} from './imageKit';
import { boundsOf, checkBox, ISLAND_NAMES, readPlace, restyle, spanKm } from './mapKit';

const hash = 'a'.repeat(64);
const file = (mime: string, size = 10) => ({ hash, name: 't', mime, size });
const question = (id: string, pin: string, answer: number | number[] = 0) => ({
  id,
  pin,
  q: 'Q?',
  options: ['a', 'b', 'c', 'd'],
  answer,
});
const DATA: ImageInteractive = {
  v: 1,
  qtype: 'one',
  pins: [
    {
      id: 'p_i',
      kind: 'info',
      x: 10,
      y: 20,
      name: 'Duck',
      info: {
        title: 'A duck',
        content: 'It <b>swims</b>.',
        media: { type: 'video', file: file('video/mp4') },
        audio: { file: file('audio/mpeg'), voice: 'alloy', text: 'A duck.\nIt swims.' },
      },
    },
    { id: 'p_q', kind: 'quiz', x: 120, y: -5, name: '' },
    { id: 'p_m', kind: 'map', x: 1, y: 1, name: '', map: { view: null } },
  ],
  quiz: [question('q1', 'p_q')],
};
const error = (v: unknown) => {
  const r = checkImage(v);
  return r.ok ? '' : r.error;
};

describe('dữ liệu ảnh tương tác', () => {
  it('đọc lại đúng, vị trí kẹp trong 0–100, bỏ khóa lạ', () => {
    const r = checkImage({ ...DATA, la: 1 });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.pins[1]).toMatchObject({ x: 100, y: 0 });
    expect(r.value).not.toHaveProperty('la');
    expect(readImage(JSON.stringify(r.value))).toEqual(r.value);
    expect(readImage('hỏng')).toEqual({ v: 1, pins: [] });
  });
  it('giới hạn: 30 icon, 50 câu, chữ Content, video 50 MB', () => {
    const many = Array.from({ length: MAX_PINS + 1 }, (_, i) => emptyPin(`p${i}`, 'quiz', 1, 1));
    expect(error({ v: 1, pins: many })).toContain('30 icon');
    const quiz = Array.from({ length: 51 }, (_, i) => question(`q${i}`, 'p_q'));
    expect(error({ ...DATA, quiz })).toContain('50');
    const long = { title: '', content: 'a'.repeat(CONTENT_MAX + 1) };
    expect(error({ v: 1, pins: [{ ...DATA.pins[0], info: long }] })).toContain('Content');
    const big = { title: '', content: '', media: { type: 'video', file: file('video/mp4', 6e7) } };
    expect(error({ v: 1, pins: [{ ...DATA.pins[0], info: big }] })).toContain('50 MB');
  });
  it('câu phải thuộc icon Quiz; "Chọn một" không nhận nhiều đáp án', () => {
    expect(error({ ...DATA, quiz: [question('q1', 'p_i')] })).toContain('không thuộc');
    expect(error({ ...DATA, quiz: [question('q1', 'p_q', [0, 1])] })).toContain('Chọn một');
    expect(error({ ...DATA, qtype: 'many', quiz: [question('q1', 'p_q', [0, 1])] })).toBe('');
  });
  it('link YouTube sai bị từ chối; ô link trống coi như chưa có', () => {
    const pin = (url: string) => ({
      v: 1,
      pins: [
        { ...DATA.pins[0], info: { title: '', content: '', media: { type: 'youtube', url } } },
      ],
    });
    expect(error(pin('https://example.com/x'))).toContain('YouTube');
    const empty = checkImage(pin(''));
    expect(empty.ok && empty.value.pins[0].info!.media).toBeFalsy();
    expect(youtubeOf('https://youtu.be/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
  });
  it('Content chỉ giữ đậm, nghiêng, màu token', () => {
    expect(
      cleanContent(
        '<u>a</u><span data-color="#ff0000">b</span><span data-color="token:color.accent">c</span>',
      ),
    ).toBe('ab<span data-color="token:color.accent">c</span>');
  });
  it('âm không còn khớp khi sửa chữ; tệp của icon; chữ gửi gợi ý', () => {
    const info = DATA.pins[0].info!;
    expect(speechText(info)).toBe('A duck.\nIt swims.');
    expect(audioState(info)).toBe('ok');
    expect(audioState({ ...info, title: 'A goose' })).toBe('stale');
    expect(audioState({ title: '', content: '' })).toBe('none');
    expect(imageFiles(DATA).map((f) => f.kind)).toEqual(['video', 'audio']);
    expect(infoTexts(DATA)).toEqual(['A duck.\nIt swims.']);
    const p = imageQuizPrompt(infoTexts(DATA), 3, 'easy', [], 'one');
    expect(p.user).toContain('It swims.');
    expect(JSON.stringify(p.schema)).not.toContain('"line"');
  });
});

describe('bản đồ', () => {
  it('đọc tọa độ và link Google Maps', () => {
    expect(readPlace('21.0285, 105.8542')).toEqual({ lat: 21.0285, lng: 105.8542 });
    expect(readPlace('https://www.google.com/maps/@16.0678,108.2208,13z')).toEqual({
      lat: 16.0678,
      lng: 108.2208,
      zoom: 12,
    });
    expect(readPlace('https://maps.google.com/x!3d51.5!4d-0.16')).toEqual({
      lat: 51.5,
      lng: -0.16,
    });
    expect(readPlace('abc')).toBeNull();
    expect(readPlace('95, 10')).toBeNull();
  });
  it('khung nhìn: kiểm, bề ngang, vắt kinh tuyến 180', () => {
    expect(checkBox({ n: 1, s: 2, w: 0, e: 1 })).toBeNull();
    expect(spanKm({ n: 1, s: -1, w: 0, e: 1 })).toBe(111);
    expect(boundsOf({ n: 1, s: 0, w: 170, e: -170 })).toEqual([
      [170, 0],
      [190, 1],
    ]);
  });
  it('sửa kiểu bản đồ: tên tiếng Việt, ẩn chữ ở hai quần đảo, ghi tên quần đảo, bỏ nhà 3D', () => {
    const st = restyle({
      sources: {},
      layers: [
        { id: 'place', type: 'symbol', layout: { 'text-field': ['get', 'name'] } },
        { id: 'ref', type: 'symbol', layout: { 'text-field': '{ref}' } },
        { id: 'b3d', type: 'fill-extrusion' },
        { id: 'building', type: 'fill', maxzoom: 14 },
      ],
    });
    const byId = Object.fromEntries(st.layers.map((l) => [l.id, l]));
    expect(byId.b3d).toBeUndefined();
    expect(byId.building.maxzoom).toBeUndefined();
    expect(JSON.stringify(byId.place.layout)).toContain('name:vi');
    for (const id of ['place', 'ref']) expect(JSON.stringify(byId[id].layout)).toContain('within');
    expect(JSON.stringify(st.sources)).toContain('Hoàng Sa');
    expect(ISLAND_NAMES.map((x) => x.name.replace('\n', ' '))).toEqual([
      'Quần đảo Hoàng Sa (Việt Nam)',
      'Quần đảo Trường Sa (Việt Nam)',
    ]);
    expect(() => restyle({})).toThrow();
  });
});

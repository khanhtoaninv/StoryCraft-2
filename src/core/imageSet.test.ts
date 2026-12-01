// Hình ảnh nhiều ảnh (SPEC §11.7): đổi bài cũ, kiểm dữ liệu, lệnh sửa, khung ảnh và vị trí icon.
import { describe, expect, it } from 'vitest';
import { checkDraftData, filesOf } from './draftKit';
import {
  FRAME_H,
  FRAME_W,
  imageRect,
  panFraming,
  pinAt,
  pinPoint,
  zoomFraming,
} from './imageFraming';
import type { ImageInteractive } from './imageKit';
import {
  addImage,
  addPin,
  addBlock,
  firstBlock,
  joinSet,
  markAnswer,
  newPin,
  removeImage,
  removePin,
  replaceQuestions,
  setImageFile,
  setQuestion,
  splitSet,
} from './imageOps';
import { checkSet, emptySet, openSet, readStored, upgradeImage, type ImageSet } from './imageSet';

const png = { hash: 'a'.repeat(64), name: 'a.png', mime: 'image/png', size: 1 };
const two = { ...png, hash: 'b'.repeat(64) };
const mp3 = { hash: 'c'.repeat(64), name: 'c.mp3', mime: 'audio/mpeg', size: 1 };
const q = (id: string, pin: string) => ({
  id,
  pin,
  q: id,
  options: ['a', 'b', 'c', 'd'],
  answer: 0,
});
const OLD: ImageInteractive = {
  v: 1,
  qtype: 'one',
  pins: [
    { id: 'i', kind: 'info', x: 10, y: 20, name: 'A', info: { title: 'T', content: '' } },
    { id: 'z', kind: 'quiz', x: 95, y: 50, name: 'Cũ' },
    { id: 'low', kind: 'map', x: 50, y: 98, name: '', map: { view: null } },
  ],
  quiz: [q('q1', 'z'), q('q2', 'z'), q('q3', 'z')],
};

describe('đổi bài cũ sang v:2', () => {
  it('icon Quiz nhiều câu tách ra cạnh nhau; mỗi icon một câu; dữ liệu mới hợp lệ', () => {
    const s = upgradeImage(OLD, 16 / 9);
    const quiz = s.images[0].pins.filter((p) => p.kind === 'quiz');
    expect(quiz.map((p) => p.x)).toEqual([95, 91, 87]);
    expect(s.quiz!.map((x) => x.pin)).toEqual(quiz.map((p) => p.id));
    expect(new Set(quiz.map((p) => p.id)).size).toBe(3);
    expect(checkSet(s).ok).toBe(true);
    expect(openSet(s, 1)).toBe(s);
  });
  it('ảnh rộng hơn khung: giữ giữa, vị trí đúng điểm cũ', () => {
    const ratio = 3;
    const s = upgradeImage(OLD, ratio);
    expect(s.images[0].crop).toBeUndefined();
    const rect = imageRect({ w: FRAME_W, h: FRAME_H }, ratio);
    const p = s.images[0].pins[0];
    const at = pinPoint({ w: FRAME_W, h: FRAME_H }, p.x, p.y);
    expect(at.y).toBeCloseTo(rect.y + 0.2 * rect.h, 0);
  });
  it('ảnh cao: chọn tâm khung chứa nhiều icon nhất, icon ngoài kéo vào mép', () => {
    const s = upgradeImage(
      {
        v: 1,
        pins: [
          { id: 'a', kind: 'map', x: 20, y: 80, name: '', map: { view: null } },
          { id: 'b', kind: 'map', x: 30, y: 90, name: '', map: { view: null } },
          { id: 'c', kind: 'map', x: 40, y: 5, name: '', map: { view: null } },
        ],
      },
      3 / 4,
    );
    const crop = s.images[0].crop!;
    expect(crop.y).toBeGreaterThan(70);
    const [a, b, c] = s.images[0].pins;
    expect([a.y, b.y].every((y) => y > 5 && y < 95)).toBe(true);
    expect(c.y).toBe(5);
    const box = { w: FRAME_W, h: FRAME_H };
    const rect = imageRect(box, 3 / 4, crop);
    expect(pinPoint(box, a.x, a.y).y).toBeCloseTo(rect.y + 0.8 * rect.h, -1);
  });
});

describe('khung ảnh và icon', () => {
  const box = { w: FRAME_W, h: FRAME_H };
  it('vừa ngang, không nhỏ hơn khung, không hở hai bên', () => {
    expect(imageRect(box, 4 / 3)).toMatchObject({ w: FRAME_W, x: 0 });
    const out = zoomFraming(box, 4 / 3, { z: 1, x: 50, y: 50 }, 0.2, 0, 0, 6);
    expect(out.z).toBe(1);
    const moved = panFraming(box, 4 / 3, { z: 2, x: 50, y: 50 }, 1e6, 1e6);
    expect(imageRect(box, 4 / 3, moved)).toMatchObject({ x: 0, y: 0 });
    expect(zoomFraming(box, 2, { z: 1, x: 50, y: 50 }, 9, 0, 0, 2.5).z).toBe(2.5);
  });
  it('icon đứng theo khung dạy cả trong khung cao hơn', () => {
    const tall = { w: FRAME_W, h: FRAME_H + 200 };
    expect(pinPoint(tall, 50, 50)).toEqual({ x: FRAME_W / 2, y: FRAME_H / 2 + 100 });
    expect(pinAt(tall, -100, 9999)).toEqual({ x: 3, y: 95 });
  });
});

describe('kiểm và sửa bài v:2', () => {
  const base = (): ImageSet => joinSet(emptySet(), png);
  it('tách tệp chính khi ghi, ghép lại khi đọc', () => {
    const { file, data } = splitSet(base());
    expect(file).toEqual(png);
    expect(data.images[0].file).toBeUndefined();
    expect(joinSet(data, file).images[0].file).toEqual(png);
  });
  it('bản đang sửa nhận ảnh trống và câu dở; áp dụng thì không', () => {
    let s = addImage(base());
    s = addPin(s, 0, newPin('p', 'quiz', 10, 10), 'q1');
    const { data } = splitSet(s);
    expect(checkSet(data).ok).toBe(false);
    const draft = checkSet(data, { draft: true });
    expect(draft.ok && draft.value.quiz![0].answer).toBe(-1);
    expect(checkDraftData('image', data).ok).toBe(true);
    expect(firstBlock(s)).toMatchObject({ image: 1 });
    s = removeImage(s, 1);
    expect(firstBlock(s)).toMatchObject({ pin: 'p' });
    s = setQuestion(s, 'p', { q: 'A?', options: ['1', '2'] });
    s = markAnswer(s, 'p', 1);
    expect(firstBlock(s)).toBeNull();
    expect(checkSet(splitSet(s).data).ok).toBe(true);
  });
  it('mỗi ảnh một bản đồ; xóa icon xóa câu; Gen Quiz giữ chỗ icon cũ', () => {
    let s = addPin(base(), 0, newPin('m', 'map', 1, 1));
    expect(addBlock(s, 0, 'map')).toBe('Mỗi ảnh một bản đồ.');
    s = addPin(s, 0, newPin('p', 'quiz', 20, 30), 'q1');
    let n = 0;
    s = replaceQuestions(
      s,
      0,
      [
        { id: 'n1', q: 'A', options: ['1', '2'], answer: 0 },
        { id: 'n2', q: 'B', options: ['1', '2'], answer: 1 },
      ],
      () => `new${++n}`,
    );
    expect(s.quiz!.map((x) => x.pin)).toEqual(['p', 'new1']);
    expect(s.images[0].pins[1]).toMatchObject({ id: 'p', x: 20, y: 30 });
    expect(removePin(s, 'p').quiz!.map((x) => x.id)).toEqual(['n2']);
  });
  it('thay ảnh giữ hoặc bỏ icon', () => {
    const s = addPin(base(), 0, newPin('m', 'map', 1, 1));
    expect(setImageFile(s, 0, two, true).images[0].pins).toHaveLength(1);
    expect(setImageFile(s, 0, two, false).images[0].pins).toHaveLength(0);
  });
  it('tệp của mọi ảnh và icon; đọc cả hai dạng', () => {
    let s = addImage(base());
    s = setImageFile(s, 1, two, true);
    s = addPin(s, 1, {
      ...newPin('a', 'audio', 5, 5),
      sound: { voice: '', text: '', file: mp3, lines: [] },
    });
    const raw = JSON.stringify(splitSet(s).data);
    expect(filesOf('image', JSON.stringify(png), raw).map((f) => f.hash[0])).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(readStored(raw).v).toBe(2);
    expect(readStored(JSON.stringify(OLD)).v).toBe(1);
    expect(readStored('{').v).toBe(1);
  });
});

// Tô từng chữ khi đọc và chỗ đặt khung từ mới (SPEC §11.7, đợt 0.12.87). Hàm thuần.
import { describe, expect, it } from 'vitest';
import { EDGE, GAP, placeCard, spokenWord, wordLens, type Anchor } from './readingPieces';

describe('tô từng chữ khi đọc', () => {
  it('wordLens tách theo khoảng trắng', () => {
    expect(wordLens('  Hello,  big world. ')).toEqual([6, 3, 6]);
    expect(wordLens('')).toEqual([]);
  });

  it('dùng mốc từng từ nghe được khi số từ khớp', () => {
    const heard = [
      { w: 'hello', t0: 1, t1: 1.4 },
      { w: 'big', t0: 1.5, t1: 1.8 },
      { w: 'world', t0: 2, t1: 2.4 },
      { w: 'next', t0: 3, t1: 3.2 },
    ];
    const tm = { t0: 1, t1: 2.5 };
    const lens = wordLens('Hello big world');
    expect(spokenWord(lens, heard, tm, 0.5)).toBe(-1);
    expect(spokenWord(lens, heard, tm, 1.2)).toBe(0);
    expect(spokenWord(lens, heard, tm, 1.6)).toBe(1);
    expect(spokenWord(lens, heard, tm, 2.3)).toBe(2);
  });

  it('số từ không khớp thì chia thời gian của câu theo độ dài chữ', () => {
    const tm = { t0: 0, t1: 10 };
    const lens = [5, 5]; // hai từ bằng nhau: từ 2 bắt đầu giữa câu
    expect(spokenWord(lens, [], tm, 1)).toBe(0);
    expect(spokenWord(lens, [], tm, 6)).toBe(1);
    expect(spokenWord([], [], tm, 1)).toBe(-1);
  });
});

describe('chỗ đặt khung từ mới', () => {
  const host = { hostW: 1920, hostH: 1080 };
  const W = 520;
  const H = 600;
  const at = (x: number, y: number, w = 100, h = 40): Anchor => ({ x, y, w, h, ...host });
  const inside = (p: { left: number; top: number }, h = H) =>
    p.left >= EDGE && p.top >= EDGE && p.left + W <= 1920 - EDGE && p.top + h <= 1080 - EDGE;

  it('từ ở trên cao: khung nằm dưới từ, căn giữa theo từ', () => {
    const p = placeCard(at(900, 100), W, H);
    expect(p.top).toBe(100 + 40 + GAP);
    expect(p.left).toBe(950 - W / 2);
  });

  it('từ ở thấp: khung nằm trên từ', () => {
    const p = placeCard(at(900, 900), W, H);
    expect(p.top).toBe(900 - GAP - H);
  });

  it('từ sát mép trái, phải: khung không tràn khỏi khung dạy', () => {
    expect(inside(placeCard(at(0, 100), W, H))).toBe(true);
    expect(inside(placeCard(at(1820, 100), W, H))).toBe(true);
  });

  it('không đủ chỗ trên dưới: đặt bên cạnh từ', () => {
    const tall = 1000;
    const right = placeCard(at(100, 500), W, tall);
    expect(right.left).toBe(100 + 100 + GAP);
    const left = placeCard(at(1600, 500), W, tall);
    expect(left.left).toBe(1600 - GAP - W);
    expect(inside(right, tall) && inside(left, tall)).toBe(true);
  });

  it('khung cao hơn khung dạy vẫn bắt đầu từ mép trên', () => {
    expect(placeCard(at(900, 500), W, 2000).top).toBe(EDGE);
  });
});

// Kiểm đơn vị phần logic thuần của quick menu (SPEC §8.4.1): ưu tiên, tràn vào `⋯`, vị trí, lật.
import { describe, expect, it } from 'vitest';
import {
  barLimit,
  GAP,
  MAX_BAR,
  multiOnly,
  overflowEntries,
  placeBar,
  splitBar,
  type QItem,
} from './quickLogic';

const item = (id: string, prio: number, extra: Partial<QItem> = {}): QItem => ({
  id,
  label: id,
  prio,
  ...extra,
});

describe('chia nút theo độ ưu tiên', () => {
  const items = [item('a', 3), item('b', 1), item('c', 9), item('d', 2), item('e', 2)];
  it('giữ `max` nút ưu tiên cao nhất, theo thứ tự gốc; phần dư vào `⋯`', () => {
    const { bar, rest } = splitBar(items, 3);
    expect(bar.map((i) => i.id)).toEqual(['b', 'd', 'e']);
    expect(rest.map((i) => i.id)).toEqual(['a', 'c']);
  });
  it('cùng độ ưu tiên: nút đứng trước giữ chỗ', () => {
    expect(splitBar(items, 2).bar.map((i) => i.id)).toEqual(['b', 'd']);
  });
  it('đủ chỗ thì không có gì vào `⋯`; max 0 thì mọi nút vào `⋯`', () => {
    expect(splitBar(items, 10).rest).toEqual([]);
    expect(splitBar(items, 0).bar).toEqual([]);
  });
  it('Text 6 nút + "Trong Block" vượt 6: nút ưu tiên thấp nhất vào `⋯`', () => {
    const text = [
      item('editText', 1),
      item('size', 2),
      item('align', 3),
      item('color', 3),
      item('fit', 4),
      item('fill', 5),
      item('inBlock', 2),
    ];
    const { bar, rest } = splitBar(text, MAX_BAR);
    expect(bar).toHaveLength(6);
    expect(bar.map((i) => i.id)).toContain('inBlock');
    expect(rest.map((i) => i.id)).toEqual(['fill']);
  });
});

describe('chọn nhiều và dòng của menu dọc', () => {
  it('chỉ giữ nút có cờ multi', () => {
    expect(multiOnly([item('a', 1, { multi: true }), item('b', 1)]).map((i) => i.id)).toEqual([
      'a',
    ]);
  });
  it('nút thừa thành dòng đầu menu dọc, kèm đường ngăn; giữ trạng thái bật', () => {
    const e = overflowEntries([item('x', 5, { pressed: true, keys: 'Ctrl X' })]);
    expect(e).toHaveLength(2);
    expect(e[0]).toMatchObject({ id: 'more-x', label: 'x', checked: true, keys: 'Ctrl X' });
    expect(e[1].sep).toBe(true);
    expect(overflowEntries([])).toEqual([]);
  });
});

describe('vị trí thanh', () => {
  const bounds = { x: 0, y: 0, w: 1000, h: 800 };
  const size = { w: 300, h: 32 };
  it('mặc định ở trên đối tượng, cách 8 px', () => {
    const p = placeBar({ x: 100, y: 300, w: 200, h: 100 }, size, bounds);
    expect(p).toEqual({ x: 100, y: 300 - GAP - 32, side: 'top' });
  });
  it('khoảng thêm phía trên (tay nắm xoay) đẩy thanh lên cao hơn', () => {
    const p = placeBar({ x: 100, y: 300, w: 200, h: 100 }, size, bounds, GAP + 24);
    expect(p.y).toBe(300 - GAP - 24 - 32);
  });
  it('sát mép trên: lật xuống dưới', () => {
    const p = placeBar({ x: 100, y: 10, w: 200, h: 100 }, size, bounds);
    expect(p).toEqual({ x: 100, y: 10 + 100 + GAP, side: 'bottom' });
  });
  it('đối tượng gần kín vùng chứa: đặt vào trong', () => {
    const p = placeBar({ x: 0, y: 10, w: 1000, h: 780 }, size, bounds);
    expect(p.side).toBe('inside');
    expect(p.y).toBeGreaterThanOrEqual(4);
  });
  it('kẹp theo chiều ngang trong vùng chứa', () => {
    expect(placeBar({ x: 900, y: 300, w: 50, h: 50 }, size, bounds).x).toBe(1000 - 300 - 4);
    expect(placeBar({ x: -50, y: 300, w: 50, h: 50 }, size, bounds).x).toBe(4);
  });
});

describe('số nút theo chỗ có', () => {
  it('đối tượng bé chỉ 4 nút; luôn ít nhất 1', () => {
    expect(barLimit(80, MAX_BAR)).toBe(4);
    expect(barLimit(400, MAX_BAR)).toBe(MAX_BAR);
    expect(barLimit(400, 3)).toBe(3);
    expect(barLimit(400, 0)).toBe(1);
  });
});

import { describe, expect, it } from 'vitest';
import { migrateCourse } from './migrate';
import { applySplitWeights, dragSplit, fillBlock, splitInfo } from './blockSplit';
import type { Layer, Obj } from './types';

const kid = (id: string, parent: string, order: number, sizing: Obj['sizing']): Obj =>
  ({
    id,
    type: 'block',
    name: id,
    x: 0,
    y: 0,
    w: 100,
    h: 100,
    rot: 0,
    hidden: false,
    locked: false,
    group: null,
    parent,
    order,
    sizing,
    layout: { mode: 'flex', dir: 'column' },
  }) as Obj;
const root = (layout: Obj['layout']): Obj =>
  ({
    id: 'r',
    type: 'block',
    name: 'r',
    x: 0,
    y: 0,
    w: 1000,
    h: 600,
    rot: 0,
    hidden: false,
    locked: false,
    group: null,
    layout,
  }) as Obj;
const layerOf = (objects: Obj[]) => ({ id: 'L', objects }) as unknown as Layer;
const fill = { w: 'fill', h: 'fill' } as const;

describe('chia vùng Block (0.10.1)', () => {
  it('flex hàng: các đường chia nằm giữa các con; con cỡ cố định thì không chia được', () => {
    const r = root({ mode: 'flex', dir: 'row' });
    const l = layerOf([
      r,
      kid('a', 'r', 0, { ...fill, grow: 3 }),
      kid('b', 'r', 1, fill),
      kid('c', 'r', 2, fill),
    ]);
    const info = splitInfo(l, r)!;
    expect(info.kind).toBe('flex');
    expect(info.weights.x).toEqual([3, 1, 1]);
    expect(info.lines.map((x) => [x.axis, x.index, x.before, x.after])).toEqual([
      ['x', 0, ['a'], ['b']],
      ['x', 1, ['b'], ['c']],
    ]);
    const fixed = layerOf([r, kid('a', 'r', 0, { w: 'fixed', h: 'fill' }), kid('b', 'r', 1, fill)]);
    expect(splitInfo(fixed, r)).toBeNull();
  });
  it('lưới 2×2: đường dọc và ngang là cả cột / cả hàng', () => {
    const r = root({ mode: 'grid', cols: 2, rows: 2 });
    const l = layerOf([r, ...['a', 'b', 'c', 'd'].map((id, i) => kid(id, 'r', i, fill))]);
    const info = splitInfo(l, r)!;
    expect(info.lines).toEqual([
      { axis: 'x', index: 0, before: ['a', 'c'], after: ['b', 'd'] },
      { axis: 'y', index: 0, before: ['a', 'b'], after: ['c', 'd'] },
    ]);
  });
  it('kéo giữ tổng trọng số của hai rãnh, rãnh khác không đổi, không nhỏ hơn 10% mẹ', () => {
    const w = [1, 1, 1];
    const out = dragSplit(w, 0, 100, [300, 300], 900);
    expect(out[0] + out[1]).toBeCloseTo(2, 5);
    expect(out[2]).toBe(1);
    expect(out[0]).toBeCloseTo((2 * 400) / 600, 2);
    // Kéo quá: rãnh sau còn đúng 10% của mẹ (90 px).
    const far = dragSplit(w, 0, 9999, [300, 300], 900);
    expect(far[1] / (far[0] + far[1])).toBeCloseTo(90 / 600, 2);
    const back = dragSplit(w, 0, -9999, [300, 300], 900);
    expect(back[0] / (back[0] + back[1])).toBeCloseTo(90 / 600, 2);
  });
  it('ghi trọng số: flex vào grow của con, lưới vào colW / rowH', () => {
    const r = root({ mode: 'flex', dir: 'row' });
    const l = layerOf([r, kid('a', 'r', 0, fill), kid('b', 'r', 1, fill)]);
    applySplitWeights(l, r, 'x', [1.5, 0.5]);
    expect(l.objects.filter((o) => o.parent).map((o) => o.sizing?.grow)).toEqual([1.5, 0.5]);
    const g = root({ mode: 'grid', cols: 2, rows: 1 });
    const lg = layerOf([g, kid('a', 'r', 0, fill), kid('b', 'r', 1, fill)]);
    applySplitWeights(lg, g, 'x', [2, 1]);
    expect(g.layout?.colW).toEqual([2, 1]);
  });
  it('phủ đầy: con thành fill cả hai trục, tắt xuống dòng, bỏ tỉ lệ cũ', () => {
    const r = root({ mode: 'flex', dir: 'row', wrap: true });
    const l = layerOf([
      r,
      kid('a', 'r', 0, { w: 'fixed', h: 'fixed', wPct: 30 }),
      kid('b', 'r', 1, undefined),
    ]);
    expect(fillBlock(l, r)).toBe(true);
    expect(r.layout?.wrap).toBe(false);
    expect(splitInfo(l, r)?.weights.x).toEqual([1, 1]);
  });
  it('bản 9 lên bản 10: chỉ đổi số bản, lưới cũ vẫn chia đều', () => {
    const v9 = { formatVersion: 9, id: 'x', scenes: [{ layout: { mode: 'grid', cols: 2 } }] };
    expect(migrateCourse(v9)).toEqual({ ...v9, formatVersion: 11 });
  });
});

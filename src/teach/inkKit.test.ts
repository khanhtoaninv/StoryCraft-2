// Mốc 13a: hình học nét vẽ, tẩy, chọn nét, lịch sử hoàn tác của màn dạy (hàm thuần).
import { describe, expect, it } from 'vitest';
import {
  HISTORY_MAX,
  History,
  applyInk,
  cloneStroke,
  dense,
  emptyInk,
  eraseAt,
  fmtTime,
  inkCount,
  outline,
  pickStroke,
  scaleStroke,
  serInk,
  snapLine,
  strokeBox,
  zoomTo,
  type Stroke,
} from './inkKit';

const line = (x0: number, y0: number, x1: number, y1: number): Stroke => ({
  t: 'p',
  c: '#000',
  w: 4,
  p: [
    [x0, y0],
    [x1, y1],
  ],
});

describe('hình học nét vẽ', () => {
  it('dense thêm điểm giữa đoạn dài, giữ điểm đầu và cuối', () => {
    const r = dense([
      [0, 0],
      [100, 0],
    ]);
    expect(r.length).toBeGreaterThan(4);
    expect(r[0]).toEqual([0, 0]);
    expect(r.at(-1)).toEqual([100, 0]);
  });

  it('pickStroke trả nét trên cùng trúng điểm, không trúng thì null', () => {
    const a = line(0, 0, 200, 0);
    const b = line(0, 0, 200, 0);
    expect(pickStroke([a, b], [100, 3])).toBe(b);
    expect(pickStroke([a, b], [100, 300])).toBeNull();
  });

  it('eraseAt xóa nét bị chạm, giữ nguyên mảng nếu không chạm', () => {
    const a = line(0, 0, 200, 0);
    const b = line(0, 500, 200, 500);
    const list = [a, b];
    expect(eraseAt(list, [100, 10])).toEqual([b]);
    expect(eraseAt(list, [900, 900])).toBe(list);
  });

  it('hình chữ nhật chọn được theo đường viền, không theo ruột', () => {
    const r: Stroke = {
      t: 's',
      k: 'rect',
      c: '#000',
      w: 4,
      p: [
        [100, 100],
        [400, 300],
      ],
    };
    expect(pickStroke([r], [250, 100])).toBe(r);
    expect(pickStroke([r], [250, 200])).toBeNull();
    expect(outline({ ...r, k: 'circle' })).toHaveLength(40);
  });

  it('snapLine: ngang / dọc theo trục lệch nhiều hơn, Ctrl cho đường chéo 45°', () => {
    expect(snapLine([0, 0], [100, 20], false)).toEqual([100, 0]);
    expect(snapLine([0, 0], [20, 100], false)).toEqual([0, 100]);
    const d = snapLine([0, 0], [100, 40], true);
    expect(Math.abs(d[0])).toBe(Math.abs(d[1]));
  });

  it('strokeBox bao hết điểm; scaleStroke giãn quanh điểm neo', () => {
    const b = strokeBox(line(10, 20, 110, 70));
    expect(b).toMatchObject({ x: 10, y: 20, w: 100, h: 50 });
    const s = scaleStroke(
      [
        [10, 10],
        [20, 20],
      ],
      10,
      10,
      2,
      3,
    );
    expect(s).toEqual([
      [10, 10],
      [30, 40],
    ]);
  });

  it('cloneStroke sao sâu: sửa bản sao không đổi bản gốc', () => {
    const a = line(0, 0, 10, 10);
    const c = cloneStroke(a);
    c.p[0]![0] = 99;
    expect(a.p[0]![0]).toBe(0);
  });

  it('zoomTo phóng vùng đầy khung và giữ vùng ở giữa', () => {
    const [tx, ty, k] = zoomTo({ x: 100, y: 50, w: 200, h: 100 }, 800, 400);
    expect(k).toBe(4);
    expect(tx + 100 * k).toBeCloseTo(0);
    expect(ty + 50 * k).toBeCloseTo(0);
  });

  it('fmtTime hiện phút:giây', () => {
    expect(fmtTime(65_000)).toBe('1:05');
    expect(fmtTime(600_000)).toBe('10:00');
  });
});

describe('lịch sử hoàn tác theo trang', () => {
  it('push chỉ ghi khi trạng thái đổi; undo / redo đi lại đúng', () => {
    const h = new History('a');
    expect(h.push('a')).toBe(false);
    expect(h.push('b')).toBe(true);
    expect(h.push('c')).toBe(true);
    expect(h.undo('c')).toBe('b');
    expect(h.undo('b')).toBe('a');
    expect(h.undo('a')).toBeNull();
    expect(h.redo('a')).toBe('b');
    expect(h.redo('b')).toBe('c');
    expect(h.redo('c')).toBeNull();
  });

  it('thao tác mới sau khi lùi thì bỏ nhánh làm lại', () => {
    const h = new History('a');
    h.push('b');
    h.undo('b');
    h.push('x');
    expect(h.depth.redo).toBe(0);
  });

  it(`giữ tối đa ${HISTORY_MAX} bước`, () => {
    const h = new History('0');
    for (let i = 1; i <= HISTORY_MAX + 20; i++) h.push(String(i));
    expect(h.depth.undo).toBe(HISTORY_MAX);
  });

  it('serInk / applyInk khôi phục đủ nét, chữ, ô che, nét bảng nhỏ', () => {
    const k = emptyInk();
    k.strokes.push(line(0, 0, 5, 5));
    k.texts.push({ x: 1, y: 2, t: 'hi', c: '#000', z: 54 });
    k.covers.push({ x: 0, y: 0, w: 100, h: 50, o: false });
    k.mini = {
      on: true,
      x: 0,
      y: 0,
      w: 0.4,
      h: 0.4,
      strokes: [{ c: '#000', w: 4, a: 1, p: [[0.1, 0.1]] }],
    };
    const snap = serInk(k);
    const t = emptyInk();
    t.mini = { on: true, x: 0, y: 0, w: 0.4, h: 0.4, strokes: [] };
    applyInk(t, snap);
    expect(inkCount(t)).toBe(inkCount(k));
    expect(t.texts[0]!.t).toBe('hi');
  });
});

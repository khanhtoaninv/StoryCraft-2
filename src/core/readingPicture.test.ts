// Ảnh minh họa của bài đọc (SPEC §11.7, bản 3.11): chuyển dữ liệu, khung ảnh, co kéo, chuyển chỗ.
import { describe, expect, it } from 'vitest';
import {
  checkReading,
  movePictureTo,
  pictureBox,
  ratioName,
  resizePicture,
  type Picture,
} from './readingKit';

const file = { hash: 'b'.repeat(64), size: 1, name: 'a.png', mime: 'image/png' };
const pic = (id: string, after = 0): Picture => ({ id, file, w: 400, h: 300, width: 60, after });
const check = (data: object) => {
  const out = checkReading(data);
  if (!out.ok) throw new Error(out.error);
  return out.value;
};

describe('chuyển dữ liệu lên bản 3', () => {
  const audio = {
    file: { ...file, name: 'r.mp3', mime: 'audio/mpeg' },
    spoken: 'we grow beans',
    heard: [{ w: 'We', t0: 0, t1: 1 }],
  };
  const full = {
    v: 2,
    materials: [{ id: 'm1', type: 'paste', name: 'x', text: 'We grow beans.' }],
    source: 'BBC',
    bodyLevel: 'A2',
    blocks: [{ h: 1, runs: [{ t: 'Beans', b: true }] }, { runs: [{ t: 'We grow [[beans]].' }] }],
    images: ['s', 'm', 'l'].map((size, i) => ({ ...pic(`p${i}`, i), width: undefined, size })),
    vocab: [{ id: 'v1', mark: 'beans', word: 'bean', ipa: '/biːn/', explain: 'A seed.' }],
    audio,
    qtype: 'one',
    quiz: [{ id: 'q1', q: 'What?', options: ['a', 'b', 'c', 'd'], answer: 0, evidence: ['x'] }],
  };

  it('bản 2: s, m, l thành 40, 65, 100; mọi phần khác giữ nguyên', () => {
    const out = check(full);
    expect(out.v).toBe(3);
    expect(out.images.map((p) => p.width)).toEqual([40, 65, 100]);
    expect(out.images[0]).not.toHaveProperty('size');
    expect(out.images[0]).not.toHaveProperty('ratio');
    expect(out.blocks).toEqual(full.blocks);
    expect(out.vocab).toEqual(full.vocab);
    expect(out.materials).toEqual(full.materials);
    expect(out.audio).toEqual(audio);
    expect(out.quiz).toEqual(full.quiz);
    expect([out.source, out.bodyLevel, out.qtype]).toEqual(['BBC', 'A2', 'one']);
    // Đọc lại bản đã chuyển thì không đổi nữa.
    expect(check(out)).toEqual(out);
  });

  it('bản 1 qua bản 2 rồi lên bản 3', () => {
    const out = check({
      v: 1,
      original: 'Old.',
      blocks: [{ runs: [{ t: 'A.' }] }],
      images: [{ ...pic('p'), width: undefined, size: 's' }],
    });
    expect(out.materials.map((m) => m.text)).toEqual(['Old.']);
    expect(out.images[0].width).toBe(40);
  });

  it('giới hạn bề rộng, tỷ lệ, khung cắt', () => {
    const one = (extra: object) => check({ v: 3, images: [{ ...pic('p'), ...extra }] }).images[0];
    expect(one({ width: 5 }).width).toBe(20);
    expect(one({ width: 900 }).width).toBe(100);
    expect(one({ width: 'x' }).width).toBe(60);
    expect(one({ ratio: 9 }).ratio).toBe(4);
    expect(one({ ratio: 0.01 }).ratio).toBe(0.25);
    expect(one({ ratio: 'x' })).not.toHaveProperty('ratio');
    expect(one({ crop: { x: 50, y: 50, zoom: 1 } })).not.toHaveProperty('crop');
    expect(one({ crop: { x: -4, y: 120, zoom: 9 } }).crop).toEqual({ x: 0, y: 100, zoom: 2.5 });
  });
});

describe('khung ảnh', () => {
  it('cỡ, bo, viền theo công thức chung', () => {
    expect(pictureBox(pic('p'), 800)).toEqual({ w: 480, h: 360, radius: 43, border: 5 });
    expect(pictureBox({ ...pic('p'), ratio: 4, width: 20 }, 800)).toEqual({
      w: 160,
      h: 40,
      radius: 5,
      border: 2,
    });
  });

  it('tên tỷ lệ', () => {
    expect([undefined, 16 / 9, 1, 2].map(ratioName)).toEqual(['Gốc', '16:9', '1:1', 'Tự do']);
  });

  // Cột 1000 px, rộng 60 % = 600 px, ảnh 4:3 cao 450 px.
  const p = pic('p');
  it('góc đổi bề rộng, giữ tỷ lệ; ảnh căn giữa nên đổi gấp đôi quãng kéo', () => {
    expect(resizePicture(p, 'se', 50, 0, 1000)).toEqual({ width: 70, ratio: undefined });
    expect(resizePicture(p, 'nw', -50, 0, 1000).width).toBe(70);
    expect(resizePicture({ ...p, ratio: 1 }, 'ne', 0, -100, 1000)).toEqual({
      width: 70,
      ratio: 1,
    });
    expect(resizePicture(p, 'se', 900, 0, 1000).width).toBe(100);
    expect(resizePicture(p, 'se', -900, 0, 1000).width).toBe(20);
  });

  it('cạnh trái, phải đổi rộng giữ cao; cạnh trên, dưới đổi cao giữ rộng', () => {
    const e = resizePicture(p, 'e', 75, 40, 1000);
    expect(e.width).toBe(75);
    expect(750 / e.ratio!).toBeCloseTo(450, 0);
    expect(resizePicture(p, 'w', 75, 0, 1000).width).toBe(45);
    const s = resizePicture(p, 's', 40, 150, 1000);
    expect(s).toEqual({ width: 60, ratio: 1 });
    expect(resizePicture(p, 'n', 0, -150, 1000).ratio).toBe(1);
  });

  it('kéo cạnh giữ tỷ lệ trong 1:4 đến 4:1; không kéo thì không đổi', () => {
    expect(resizePicture(p, 's', 0, -440, 1000).ratio).toBe(4);
    expect(resizePicture(p, 's', 0, 9000, 1000).ratio).toBe(0.25);
    const wide = resizePicture({ ...p, ratio: 4 }, 'e', 400, 0, 1000);
    expect(wide.ratio).toBeLessThanOrEqual(4);
    expect(wide.width).toBe(60);
    expect(resizePicture(p, 'e', 0, 30, 1000)).toEqual({ width: 60, ratio: undefined });
  });
});

describe('kéo ảnh sang chỗ khác', () => {
  const list = [pic('a', 0), pic('b', 1), pic('c', 1), pic('d', 3)];
  const ids = (v: Picture[]) => v.map((x) => `${x.id}${x.after}`);

  it('đứng đúng hàng và đúng thứ tự trong hàng', () => {
    expect(ids(movePictureTo(list, 'a', 1, 1))).toEqual(['b1', 'a1', 'c1', 'd3']);
    expect(ids(movePictureTo(list, 'a', 1, 9))).toEqual(['b1', 'c1', 'a1', 'd3']);
    expect(ids(movePictureTo(list, 'd', 0, 0))).toEqual(['d0', 'a0', 'b1', 'c1']);
    expect(ids(movePictureTo(list, 'c', 1, 0))).toEqual(['a0', 'c1', 'b1', 'd3']);
    expect(ids(movePictureTo(list, 'a', 2, 0))).toEqual(['b1', 'c1', 'a2', 'd3']);
  });

  it('thả đúng chỗ cũ hoặc sai mã thì trả nguyên danh sách', () => {
    expect(movePictureTo(list, 'b', 1, 0)).toBe(list);
    expect(movePictureTo(list, 'x', 1, 0)).toBe(list);
  });
});

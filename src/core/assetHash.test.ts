// Mốc 10 đợt 1 (0.10.4): băm tài nguyên, gộp tài nguyên trùng khi chuyển 9 → 10, mang tài nguyên theo mẫu.
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import {
  assetBytes,
  assetHash,
  assetRefs,
  bringAssets,
  dedupeLibrary,
  pickAssets,
  remapRefs,
  sha256Hex,
} from './assetHash';
import type { Asset, Course } from './types';
import { validateCourse } from './validate';

const enc = (s: string) => new TextEncoder().encode(s);
const ref = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
const img = (body: string): Asset => ({
  name: `${body}.png`,
  type: 'image',
  src: `data:image/png;base64,${btoa(body)}`,
});

describe('SHA-256', () => {
  it('khớp node:crypto ở chuỗi rỗng, "abc", và dữ liệu dài nhiều khối', () => {
    expect(sha256Hex(enc(''))).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    );
    expect(sha256Hex(enc('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    const long = new Uint8Array(200_003).map((_, i) => (i * 31) & 0xff);
    expect(sha256Hex(long)).toBe(ref(long));
    for (const n of [55, 56, 63, 64, 65]) {
      const b = new Uint8Array(n).fill(7);
      expect(sha256Hex(b)).toBe(ref(b));
    }
  });

  it('băm byte của ảnh nhúng base64, không băm chuỗi data URL', () => {
    const a = img('xin chao');
    expect(assetHash(a)).toBe(ref(enc('xin chao')));
    expect([...assetBytes('data:text/plain,a%20b')]).toEqual([...enc('a b')]);
  });
});

describe('tham chiếu tài nguyên', () => {
  it('tìm và đổi `asset:<id>` ở mọi chuỗi, kể cả trong HTML', () => {
    const v = { img: 'asset:a_1', html: '<img src="asset:a_2"> và asset:a_1', n: 3 };
    expect([...assetRefs(v)].sort()).toEqual(['a_1', 'a_2']);
    const out = remapRefs(v, new Map([['a_1', 'a_9']]));
    expect(out).toEqual({ img: 'asset:a_9', html: '<img src="asset:a_2"> và asset:a_9', n: 3 });
    expect(v.img).toBe('asset:a_1');
  });
});

describe('gộp tài nguyên trùng (hàm chuyển 9 → 10, Q4)', () => {
  it('ghi hash, gộp bản trùng về id gặp trước, trỏ lại đối tượng, giữ Script', () => {
    const data = {
      library: {
        a1: img('meo'),
        a2: { ...img('meo'), name: 'meo-2.png' },
        a3: img('cho'),
        s1: { name: 'x.wav', type: 'audio', src: 'data:audio/wav;base64,QUJD' } as Asset,
        s2: {
          name: 'y.wav',
          type: 'audio',
          src: 'data:audio/wav;base64,QUJD',
          script: { lines: [{ t0: 0, t1: 1, html: 'A' }] },
        } as Asset,
      },
      objs: [{ src: 'asset:a2' }, { html: '<p>asset:a3</p>' }, { a: 'asset:s2' }],
    };
    const { data: out, merged } = dedupeLibrary(data);
    expect(merged).toBe(2);
    expect(Object.keys(out.library)).toEqual(['a1', 'a3', 's1']);
    expect(Object.values(out.library).every((a) => /^[0-9a-f]{64}$/.test(a.hash!))).toBe(true);
    expect(out.library.s1.script?.lines).toHaveLength(1);
    expect(out.objs).toEqual([{ src: 'asset:a1' }, { html: '<p>asset:a3</p>' }, { a: 'asset:s1' }]);
  });

  it('course bản 9 có ảnh trùng: mở được, báo số đã gộp, chỉ còn một ảnh', () => {
    const c9 = structuredClone(sample) as Record<string, unknown> & {
      library: Record<string, Asset>;
    };
    c9.formatVersion = 9;
    for (const a of Object.values(c9.library)) delete a.hash;
    c9.library.a_cat2 = { ...c9.library.a_cat, name: 'meo-copy.svg' };
    const sl = (c9 as unknown as Course).scenes[0].slides[0];
    sl.layers[0].objects.push({
      id: 'o_copy',
      type: 'image',
      name: 'Ảnh',
      x: 0,
      y: 0,
      w: 100,
      h: 100,
      img: { items: [{ src: 'asset:a_cat2' }] },
    });
    const v = validateCourse(c9);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.mergedAssets).toBe(1);
    expect(v.course.library.a_cat2).toBeUndefined();
    expect(v.course.library.a_cat.hash).toMatch(/^[0-9a-f]{64}$/);
    const o = v.course.scenes[0].slides[0].layers[0].objects.find((x) => x.id === 'o_copy');
    expect(o?.img?.items?.[0].src).toBe('asset:a_cat');
  });

  it('course không trùng: không gộp, dữ liệu khác chỉ thêm hash', () => {
    const c9 = structuredClone(sample) as unknown as Omit<Course, 'formatVersion'> & {
      formatVersion: number;
    };
    c9.formatVersion = 9;
    for (const a of Object.values(c9.library)) delete a.hash;
    const v = validateCourse(c9);
    expect(v.ok && v.mergedAssets).toBeFalsy();
    if (!v.ok) return;
    expect(v.course.library).toEqual(sample.library);
    expect({ ...v.course, library: null }).toEqual({ ...sample, library: null });
  });
});

describe('mang tài nguyên theo mẫu', () => {
  it('pickAssets lấy đúng tài nguyên mẫu trỏ tới, kèm hash', () => {
    const lib = { a1: img('meo'), a2: img('cho') };
    const got = pickAssets(lib, [{ img: { items: [{ src: 'asset:a1' }] } }]);
    expect(Object.keys(got)).toEqual(['a1']);
    expect(got.a1.hash).toBe(assetHash(lib.a1));
  });

  it('bringAssets: trùng nội dung thì dùng lại, trùng id khác nội dung thì cấp id mới, chưa có thì thêm', () => {
    const library = { x: img('meo'), a2: img('khac') };
    const source = { a1: img('meo'), a2: img('cho'), a3: img('ga') };
    const objs = [{ s: 'asset:a1' }, { s: 'asset:a2' }, { s: 'asset:a3' }, { s: 'asset:zz' }];
    const { add, map } = bringAssets(library, source, objs);
    expect(map.get('a1')).toBe('x');
    const a2 = map.get('a2')!;
    expect(a2).not.toBe('a2');
    expect(add[a2].hash).toBe(assetHash(source.a2));
    expect(add.a3).toBeTruthy();
    expect(map.has('a3')).toBe(false);
    expect(Object.keys(add)).toHaveLength(2);
    expect(remapRefs(objs, map)).toEqual([
      { s: 'asset:x' },
      { s: `asset:${a2}` },
      { s: 'asset:a3' },
      { s: 'asset:zz' },
    ]);
  });
});

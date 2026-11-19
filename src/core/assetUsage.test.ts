// Mốc 10 đợt 4 (0.10.7): nơi dùng của tài nguyên.
import { describe, expect, it } from 'vitest';
import sample from '../../docs/vi-du/course-mau.json';
import { assetUsage, unusedAssets } from './assetUsage';
import type { Course } from './types';

const base = () => structuredClone(sample) as unknown as Course;

describe('nơi dùng của tài nguyên', () => {
  it('course mẫu: mọi tài nguyên đều có nơi dùng ở đối tượng', () => {
    const c = base();
    const use = assetUsage(c);
    for (const id of Object.keys(c.library)) expect(use.get(id)?.length, id).toBeGreaterThan(0);
    expect(unusedAssets(c)).toEqual([]);
    const place = use.get('a_cat')![0];
    expect(place.label).toMatch(/^Slide \d+ · /);
    expect(place.objId).toBeTruthy();
  });

  it('tìm cả trong HTML, layer, trigger, thùng rác, mẫu của course; không tính chính thư viện', () => {
    const c = base();
    c.library.x1 = { name: 'x1.png', type: 'image', src: 'data:image/png;base64,eDE=' };
    c.library.x2 = { name: 'x2.png', type: 'image', src: 'data:image/png;base64,eDI=' };
    c.library.x3 = { name: 'x3.mp3', type: 'audio', src: 'data:audio/mpeg;base64,eDM=' };
    c.library.x4 = { name: 'x4.mp3', type: 'audio', src: 'data:audio/mpeg;base64,eDQ=' };
    c.library.free = { name: 'free.png', type: 'image', src: 'data:image/png;base64,ZnJlZQ==' };
    const slide = c.scenes[0].slides[0];
    slide.layers[0].objects.push({
      id: 'o_html',
      type: 'text',
      name: 'Chữ có ảnh',
      x: 0,
      y: 0,
      w: 10,
      h: 10,
      text: '<p><img src="asset:x1"></p>',
    });
    (slide.layers[0] as unknown as Record<string, unknown>).media = { src: 'asset:x2' };
    slide.trash = [
      {
        id: 'o_tr',
        type: 'audio',
        name: 'Âm đã xóa',
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        audios: ['asset:x3'],
      },
    ];
    c.templates = [
      {
        id: 'tp',
        name: 'Mẫu âm',
        kind: 'object',
        objects: [
          { id: 'o', type: 'audio', name: 'A', x: 0, y: 0, w: 1, h: 1, audios: ['asset:x4'] },
        ],
      },
    ];
    const use = assetUsage(c);
    expect(use.get('x1')!.map((p) => p.objId)).toEqual(['o_html']);
    expect(use.get('x2')![0]).toMatchObject({ layerId: slide.layers[0].id });
    expect(use.get('x2')![0].objId).toBeUndefined();
    expect(use.get('x3')![0].label).toContain('Thùng rác · Âm đã xóa');
    expect(use.get('x4')![0].label).toBe('Mẫu của tôi: Mẫu âm');
    expect(unusedAssets(c)).toEqual(['free']);
  });
});

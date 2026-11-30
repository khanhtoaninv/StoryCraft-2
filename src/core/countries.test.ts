// Quốc gia của icon Map (SPEC §11.7): danh sách, hai quần đảo thuộc Việt Nam, khung nhìn của nước.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countryBox, countryList, countryPolygons, isCountry, type Atlas } from './countries';
import { checkImage } from './imageKit';

const atlas = JSON.parse(
  readFileSync('node_modules/world-atlas/countries-10m.json', 'utf8'),
) as Atlas;

describe('quốc gia của icon Map', () => {
  it('Việt Nam đứng đầu; mọi nước trong danh sách đều có đường biên', () => {
    const list = countryList();
    expect(list[0]).toEqual({ code: 'VN', name: 'Việt Nam' });
    expect(list.filter((c) => !countryPolygons(atlas, c.code).length)).toEqual([]);
  });
  it('đảo trong vùng Hoàng Sa, Trường Sa thuộc Việt Nam, không thuộc nước khác', () => {
    const north = (code: string) =>
      countryPolygons(atlas, code).filter((p) =>
        p[0].every(([x, y]) => x > 110.8 && x < 113.4 && y > 15.2 && y < 17.4),
      ).length;
    expect(north('VN')).toBeGreaterThan(0);
    expect(north('CN')).toBe(0);
  });
  it('khung nhìn: đủ hai quần đảo; nước có lãnh thổ xa thì lấy phần chính', () => {
    const box = (code: string) => countryBox(countryPolygons(atlas, code), code)!;
    expect(box('VN').e).toBeGreaterThan(117);
    expect(box('VN').s).toBeLessThan(8);
    expect(box('FR').w).toBeGreaterThan(-10);
    expect(box('MY').w).toBeLessThan(101);
    expect(box('MY').e).toBeGreaterThan(118);
  });
  it('dữ liệu icon: giữ mã nước đúng, từ chối mã lạ', () => {
    const data = (country: string) => ({
      v: 1,
      pins: [{ id: 'm', kind: 'map', x: 1, y: 1, name: '', map: { view: null, country } }],
    });
    const ok = checkImage(data('VN'));
    expect(ok.ok && ok.value.pins[0].map!.country).toBe('VN');
    expect(isCountry('ZZ')).toBe(false);
    expect(checkImage(data('ZZ')).ok).toBe(false);
  });
});

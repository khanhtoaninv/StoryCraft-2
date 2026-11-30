import { describe, expect, it } from 'vitest';
import { countryList } from './countries';
import {
  areaText,
  figuresOf,
  gdpText,
  parseNotes,
  populationText,
  type StatsFile,
} from './countryInfo';
import notes from './countryNotes.txt?raw';
import stats from './countryStats.json';

describe('Get Info của icon Map', () => {
  it('nước nào trong danh sách cũng có từ 3 đặc điểm; không thừa mã', () => {
    const all = parseNotes(notes);
    const codes = countryList().map((c) => c.code);
    expect(codes.filter((c) => (all[c]?.length ?? 0) < 3)).toEqual([]);
    expect(Object.keys(all).filter((c) => !codes.includes(c))).toEqual([]);
  });
  it('viết số bằng tiếng Việt', () => {
    expect(areaText(1001450)).toBe('≈ 1.001.000 km²');
    expect(populationText(118365995)).toBe('≈ 118 triệu người');
    expect(populationText(1408975000)).toBe('≈ 1,41 tỷ người');
    expect(populationText(38341)).toBe('≈ 38.300 người');
    expect(gdpText(365254630180)).toBe('≈ 365 tỷ USD');
    expect(gdpText(19500000000000)).toBe('≈ 19,5 nghìn tỷ USD');
    expect(gdpText(64300000)).toBe('≈ 64,3 triệu USD');
  });
  it('ghi nguồn kèm năm; thiếu số thì nói rõ', () => {
    const file = stats as unknown as StatsFile;
    const vn = figuresOf(file, 'VN');
    expect(vn.rows.map((r) => r.label)).toEqual(['Diện tích', 'Dân số', 'GDP']);
    expect(vn.source).toMatch(/Ngân hàng Thế giới \(CC BY 4\.0\)\. Diện tích \d{4}/);
    const tw = figuresOf(file, 'TW');
    expect(tw.rows.every((r) => r.value === 'Chưa có số liệu')).toBe(true);
    expect(tw.source).toContain('không có số liệu');
  });
});

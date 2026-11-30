// "Get Info" của icon Map: đọc tệp đặc điểm nổi bật và viết số liệu (diện tích, dân số, GDP) bằng tiếng Việt.
// Hàm thuần, không tải gì. Số liệu ở `countryStats.json`, đặc điểm ở `countryNotes.txt`.

/** Giá trị và năm của số liệu. */
export type Figure = [value: number, year: number];
export interface CountryStat {
  area?: Figure;
  population?: Figure;
  gdp?: Figure;
}
export interface StatsFile {
  source: string;
  license: string;
  stats: Record<string, CountryStat>;
}

/** Mỗi dòng: MÃ | Tên | đặc điểm | đặc điểm… (dòng bắt đầu bằng # là ghi chú). */
export function parseNotes(text: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const line of text.split('\n')) {
    if (line.startsWith('#')) continue;
    const [code, , ...notes] = line.split('|').map((x) => x.trim());
    if (code) out[code] = notes.filter(Boolean);
  }
  return out;
}

const num = (v: number, digits: number) =>
  new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: digits }).format(v);

export const NO_FIGURE = 'Chưa có số liệu';

export const areaText = (v: number) => `≈ ${num(v, 4)} km²`;
export function populationText(v: number) {
  if (v >= 1e9) return `≈ ${num(v / 1e9, 3)} tỷ người`;
  if (v >= 1e6) return `≈ ${num(v / 1e6, 3)} triệu người`;
  return `≈ ${num(v, 3)} người`;
}
export function gdpText(v: number) {
  if (v >= 1e12) return `≈ ${num(v / 1e12, 3)} nghìn tỷ USD`;
  if (v >= 1e9) return `≈ ${num(v / 1e9, 3)} tỷ USD`;
  return `≈ ${num(v / 1e6, 3)} triệu USD`;
}

const ROWS = [
  { key: 'area', label: 'Diện tích', text: areaText },
  { key: 'population', label: 'Dân số', text: populationText },
  { key: 'gdp', label: 'GDP', text: gdpText },
] as const;

/** Ba hàng số liệu và dòng ghi nguồn, năm. */
export function figuresOf(file: StatsFile, code: string) {
  const stat = file.stats[code] ?? {};
  const rows = ROWS.map((r) => ({
    label: r.label,
    value: stat[r.key] ? r.text(stat[r.key]![0]) : NO_FIGURE,
  }));
  const years = ROWS.filter((r) => stat[r.key]).map((r) => `${r.label} ${stat[r.key]![1]}`);
  const source = years.length
    ? `Nguồn: ${file.source} (${file.license}). ${years.join(' · ')}.`
    : `${file.source} không có số liệu cho nơi này.`;
  return { rows, source };
}

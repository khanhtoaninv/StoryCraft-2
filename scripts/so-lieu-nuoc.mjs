// Đóng gói số liệu các nước cho "Get Info" của icon Map. Nguồn: Ngân hàng Thế giới (CC BY 4.0).
// Tải ba tệp (mỗi tệp một chỉ số) vào một thư mục rồi chạy: node scripts/so-lieu-nuoc.mjs <thư mục> <ngày tải>
//   https://api.worldbank.org/v2/country/all/indicator/<chỉ số>?format=json&per_page=400&mrnev=1
//   <chỉ số> = AG.SRF.TOTL.K2 | SP.POP.TOTL | NY.GDP.MKTP.CD, lưu tên <chỉ số>.json
import fs from 'node:fs';
import path from 'node:path';

const [dir, fetched] = process.argv.slice(2);
const KEYS = { area: 'AG.SRF.TOTL.K2', population: 'SP.POP.TOTL', gdp: 'NY.GDP.MKTP.CD' };
const stats = {};
for (const [key, id] of Object.entries(KEYS)) {
  const [, rows] = JSON.parse(fs.readFileSync(path.join(dir, id + '.json'), 'utf8'));
  for (const r of rows) {
    const code = r.country?.id;
    // Mã bắt đầu bằng số hoặc mã vùng gộp không khớp nước nào của app thì không dùng tới.
    if (!/^[A-Z]{2}$/.test(code) || typeof r.value !== 'number' || !(r.value > 0)) continue;
    (stats[code] ??= {})[key] = [Math.round(r.value), Number(r.date)];
  }
}
const lines = Object.keys(stats)
  .sort()
  .map((c) => `    "${c}": ${JSON.stringify(stats[c])}`);
fs.writeFileSync(
  'src/core/countryStats.json',
  `{\n  "source": "Ngân hàng Thế giới",\n  "license": "CC BY 4.0",\n  "fetched": ${JSON.stringify(fetched)},\n  "stats": {\n${lines.join(',\n')}\n  }\n}\n`,
);
console.log(lines.length, 'mã');

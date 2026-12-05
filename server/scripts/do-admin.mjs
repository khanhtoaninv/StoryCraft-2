// Đo thời gian các đường API mà màn Admin gọi (không cần trình duyệt).
//
// Chạy trên MÁY CHỦ THỬ RIÊNG, không chạy trên 8787 của người dùng (kịch bản nạp dữ liệu thử và tạo trường):
//   npx wrangler dev --config server/wrangler.toml --ip 127.0.0.1 --port 8887 --persist-to .wrangler/do-admin
//   node server/scripts/do-admin.mjs --schools 166
//
// Tùy chọn:
//   --url <gốc>        mặc định http://127.0.0.1:8887
//   --schools <n>      tạo thêm trường cho đủ n (mặc định 0: đo dữ liệu có sẵn)
//   --nghi <giây>      thêm phép đo "yêu cầu đầu tiên sau khi nghỉ" (mặc định tắt)
//   --json <tệp>       ghi kết quả ra tệp JSON
//   --cho-phep-8787    cho phép chạy ở 8787 / 5173 (mặc định từ chối)
//
// Đo: (A) ping; (B) từng đường Admin, lần 1 và lần 2; (C) kiểu cũ: /sys/schools rồi gọi riêng từng trường (6 luồng
// như trình duyệt) so với đường gộp mới; (D) "bỏ đi rồi quay lại": bắn cả loạt kiểu cũ rồi chuyển ngay sang Quản
// trị / Tài khoản và đo chờ bao lâu; (E) sau khi nghỉ.
import { writeFileSync } from 'node:fs';

const argv = process.argv.slice(2);
const opt = (name, def) => {
  const i = argv.indexOf(`--${name}`);
  return i < 0 ? def : (argv[i + 1] ?? true);
};
const BASE = String(opt('url', 'http://127.0.0.1:8887')).replace(/\/+$/, '');
const WANT = Number(opt('schools', 0));
const IDLE = Number(opt('nghi', 0));
const OUT = opt('json', '');
const PASS = 'matkhau123';
const EMAIL = 'admin@thu.local';

if (/:(8787|5173)$/.test(BASE) && !argv.includes('--cho-phep-8787')) {
  console.error('Từ chối: cổng này là máy chủ của người dùng. Dùng máy chủ riêng (xem đầu tệp).');
  process.exit(2);
}

let cookie = '';
const ms = (t0) => Math.round(performance.now() - t0);

async function call(method, path, body) {
  const t0 = performance.now();
  try {
    const r = await fetch(BASE + path, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(300_000),
    });
    const set = r.headers.getSetCookie?.() ?? [];
    if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
    const text = await r.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      /* không phải JSON */
    }
    return { ok: r.ok, status: r.status, ms: ms(t0), bytes: text.length, data };
  } catch (e) {
    return { ok: false, status: 0, ms: ms(t0), bytes: 0, data: null, err: String(e) };
  }
}

const rows = [];
const note = (group, name, r, extra = '') => {
  rows.push({ group, name, ms: r.ms, status: r.status, bytes: r.bytes, extra });
  const flag = r.ok ? '' : `  !! ${r.status} ${r.err ?? ''}`;
  console.log(`${String(r.ms).padStart(7)} ms  ${String(r.status).padStart(3)}  ${name}${extra ? `  (${extra})` : ''}${flag}`);
};
const head = (t) => console.log(`\n== ${t}`);

/** Chạy `fn` cho từng phần tử, tối đa `n` luồng cùng lúc (trình duyệt giới hạn 6 kết nối mỗi nguồn). */
async function pool(list, n, fn) {
  const out = new Array(list.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, list.length) }, async () => {
      while (next < list.length) {
        const i = next++;
        out[i] = await fn(list[i], i);
      }
    }),
  );
  return out;
}

// ---------- chuẩn bị ----------
head('Chuẩn bị');
let r = await call('GET', '/api/thu/ping');
if (r.status === 0) {
  console.error(`Không nối được ${BASE}. Chạy máy chủ riêng trước (xem đầu tệp).`);
  process.exit(1);
}
note('chuẩn bị', 'ping lần đầu', r);
r = await call('POST', '/api/v1/dev/seed', {});
if (!r.ok) {
  console.error(`Nạp dữ liệu thử lỗi ${r.status}: máy chủ cần DEV_TOOLS=1 (có sẵn ở wrangler.toml khi chạy trên máy).`);
  process.exit(1);
}
r = await call('POST', '/api/v1/auth/login', { email: EMAIL, password: PASS });
if (!r.ok) {
  console.error(`Đăng nhập ${EMAIL} lỗi ${r.status}.`);
  process.exit(1);
}
note('chuẩn bị', 'đăng nhập Admin', r);

let schools = (await call('GET', '/api/v1/sys/schools?lite=1')).data ?? [];
if (schools.length < WANT) {
  const t0 = performance.now();
  const need = WANT - schools.length;
  await pool(Array.from({ length: need }, (_, i) => i), 4, (i) =>
    call('POST', '/api/v1/schools', { name: `Trường đo ${Date.now().toString(36)}-${i}` }),
  );
  console.log(`Đã tạo thêm ${need} trường (${ms(t0)} ms).`);
  schools = (await call('GET', '/api/v1/sys/schools?lite=1')).data ?? [];
}
console.log(`Số trường: ${schools.length}`);
const ids = schools.map((s) => s.id);

// ---------- A, B: từng đường ----------
head('B. Từng đường Admin (lần 1 = có thể nguội, lần 2 = nóng)');
const paths = [
  ['Quản trị: /schools', '/api/v1/schools'],
  ['Quản trị: /sys/convert', '/api/v1/sys/convert'],
  ['Quản trị: /sys/people', '/api/v1/sys/people'],
  ['Tài khoản: /sys/users', '/api/v1/sys/users'],
  ['Trường: /sys/schools (đầy đủ)', '/api/v1/sys/schools'],
  ['Hộp chọn: /sys/schools?lite=1', '/api/v1/sys/schools?lite=1'],
  ['Giáo viên: /sys/across/members', '/api/v1/sys/across/members'],
  ['Học sinh: /sys/across/students', '/api/v1/sys/across/students'],
  ['Lớp: /sys/across/classes', '/api/v1/sys/across/classes'],
  ['Thùng rác: /sys/trash', '/api/v1/sys/trash'],
  ['Nhật ký: /sys/log', '/api/v1/sys/log'],
];
for (const [name, p] of paths) {
  for (const k of [1, 2]) note('đường', `${name} #${k}`, await call('GET', p));
}

// ---------- C: kiểu cũ và mới ----------
head('C. Màn Giáo viên: kiểu cũ (đếm từng trường + 1 yêu cầu mỗi trường, 6 luồng) và kiểu mới');
{
  const t0 = performance.now();
  const a = await call('GET', '/api/v1/sys/schools');
  const parts = await pool(ids, 6, (id) => call('GET', `/api/v1/schools/${id}/members`));
  const bad = parts.filter((p) => !p.ok).length;
  const total = ms(t0);
  note('so sánh', 'KIỂU CŨ tổng (sys/schools + N × /members)', { ms: total, status: 200, bytes: 0, ok: true }, `${ids.length} trường, ${bad} lỗi; riêng /sys/schools ${a.ms} ms`);
  const sorted = parts.map((p) => p.ms).sort((x, y) => x - y);
  console.log(`          mỗi yêu cầu: nhanh nhất ${sorted[0]} ms, giữa ${sorted[sorted.length >> 1]} ms, chậm nhất ${sorted.at(-1)} ms`);
  const t1 = performance.now();
  const lite = await call('GET', '/api/v1/sys/schools?lite=1');
  const m = await call('GET', '/api/v1/sys/across/members');
  note('so sánh', 'KIỂU MỚI tổng (lite + across/members)', { ms: ms(t1), status: m.status, bytes: m.bytes, ok: m.ok }, `lite ${lite.ms} ms, across ${m.ms} ms, failed=${m.data?.failed ?? '?'}`);
}

// ---------- D: bỏ đi rồi quay lại ----------
head('D. Bỏ mục nặng giữa chừng rồi quay lại Quản trị / Tài khoản');
{
  // Trình duyệt không hủy yêu cầu đang chờ khi chuyển mục: bắn cả loạt rồi đo ngay.
  const t0 = performance.now();
  const burst = pool(ids, 6, (id) => call('GET', `/api/v1/schools/${id}/members`));
  await new Promise((res) => setTimeout(res, 300));
  const q = await call('GET', '/api/v1/sys/people');
  note('quay lại', 'Quản trị (/sys/people) khi loạt kiểu cũ còn chạy', q);
  const u = await call('GET', '/api/v1/sys/users');
  note('quay lại', 'Tài khoản (/sys/users) khi loạt kiểu cũ còn chạy', u);
  await burst;
  console.log(`          loạt kiểu cũ xong sau ${ms(t0)} ms`);
  note('quay lại', 'Quản trị sau khi loạt đã xong', await call('GET', '/api/v1/sys/people'));
}

// ---------- E: nghỉ ----------
if (IDLE > 0) {
  head(`E. Yêu cầu đầu tiên sau ${IDLE} giây nghỉ`);
  await new Promise((res) => setTimeout(res, IDLE * 1000));
  note('nghỉ', 'ping sau nghỉ', await call('GET', '/api/thu/ping'));
  note('nghỉ', 'Quản trị (/sys/people) sau nghỉ', await call('GET', '/api/v1/sys/people'));
  note('nghỉ', 'Giáo viên (/sys/across/members) sau nghỉ', await call('GET', '/api/v1/sys/across/members'));
}

// ---------- tóm tắt ----------
head('Tóm tắt: các đường chậm nhất');
for (const x of [...rows].sort((a, b) => b.ms - a.ms).slice(0, 8)) console.log(`${String(x.ms).padStart(7)} ms  ${x.name}`);
if (OUT) {
  writeFileSync(OUT, JSON.stringify({ base: BASE, schools: ids.length, at: new Date().toISOString(), rows }, null, 2));
  console.log(`\nĐã ghi ${OUT}`);
}

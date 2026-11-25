// Lệnh vận hành máy chủ (mốc 11 đợt 9; KIEN-TRUC 9.2, 9.3). Máy chủ phải đang chạy. Đăng nhập bằng tài
// khoản quản trị hệ thống (hỏi email, mật khẩu; hoặc đặt SC_EMAIL, SC_PASSWORD).
// Dùng:
//   npm run van-hanh -- sao-luu                      sao lưu ngay (mọi trường + sys, chép bucket dự phòng)
//   npm run van-hanh -- ds-sao-luu <trường>          các bản sao lưu của một trường (mới trước)
//   npm run van-hanh -- khoa <trường> <bat|tat>      bật / tắt chặn ghi (bảo trì) của một trường
//   npm run van-hanh -- khoi-phuc <trường> [tệp]     khôi phục trường từ bản sao lưu (mặc định bản mới nhất)
//   npm run van-hanh -- chuyen                       chuyển dữ liệu mốc 11 lên thư viện chung (mốc 12 đợt 8)
//   npm run van-hanh -- chuyen-32                    chuyển dữ liệu 0.12.21 lên bản 3.2 (sao lưu lần đầu, đối chiếu)
// Thêm `--url <địa chỉ>` để gọi môi trường khác (mặc định http://127.0.0.1:8787).
import { createInterface } from 'node:readline';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : def;
};
const base = opt('--url', 'http://127.0.0.1:8787');
const [cmd, ...rest] = args;
const USE =
  'Dùng: npm run van-hanh -- <sao-luu | ds-sao-luu <trường> | khoa <trường> <bat|tat> | khoi-phuc <trường> [tệp] | chuyen | chuyen-32>';
if (!cmd) {
  console.error(USE);
  process.exit(1);
}

function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: !!process.stdin.isTTY,
    });
    if (hidden)
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
        else if (!s.includes('\n')) rl.output.write('*');
      };
    rl.question(question, (a) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(a);
    });
  });
}

let cookie = '';
async function call(method, path, body) {
  let r;
  try {
    r = await fetch(`${base}/api/v1${path}`, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    console.error(`Không gọi được máy chủ ở ${base}. Chạy "npm run dev:server" trước.`);
    process.exit(1);
  }
  const set = r.headers.getSetCookie?.() ?? [];
  for (const c of set) if (c.startsWith('sc_sid=')) cookie = c.split(';')[0];
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error(d.message ?? `Lỗi ${r.status}`);
    process.exit(1);
  }
  return d;
}

const email = process.env.SC_EMAIL ?? (await ask('Email quản trị hệ thống: ')).trim();
const password = process.env.SC_PASSWORD ?? (await ask('Mật khẩu: ', true));
await call('POST', '/auth/login', { email, password, shared: true });
const enc = encodeURIComponent;

if (cmd === 'sao-luu') {
  const r = await call('POST', '/ops/backup');
  console.log(
    `Đã sao lưu ${r.stamp}: ${r.files.length} tệp; chép ${r.copied} tệp sang bucket dự phòng.`,
  );
} else if (cmd === 'ds-sao-luu' && rest[0]) {
  const list = await call('GET', `/ops/backups?school=${enc(rest[0])}`);
  if (!list.length) console.log('Chưa có bản sao lưu nào.');
  for (const b of list) console.log(`${b.stamp}  ${b.key}  ${b.size} byte`);
} else if (cmd === 'khoa' && rest[0] && ['bat', 'tat'].includes(rest[1])) {
  const r = await call('POST', `/ops/schools/${enc(rest[0])}/maintenance`, {
    on: rest[1] === 'bat',
  });
  console.log(r.status === 'maintenance' ? 'Đã chặn ghi (bảo trì).' : 'Đã mở lại ghi.');
} else if (cmd === 'khoi-phuc' && rest[0]) {
  const ok = await ask(
    `Khôi phục trường ${rest[0]} từ ${rest[1] ?? 'bản sao lưu mới nhất'}? Dữ liệu hiện tại của trường sẽ bị thay. Gõ "dong y" để làm: `,
  );
  if (ok.trim() !== 'dong y') {
    console.log('Đã thôi, không đổi gì.');
    process.exit(0);
  }
  const r = await call(
    'POST',
    `/ops/schools/${enc(rest[0])}/restore`,
    rest[1] ? { key: rest[1] } : {},
  );
  console.log(`Đã khôi phục từ ${r.key}.`);
  if (r.missing.length)
    console.log(`Cảnh báo: ${r.missing.length} tệp R2 không còn: ${r.missing.join(', ')}`);
} else if (cmd === 'chuyen') {
  const r = await call('POST', '/sys/convert');
  if (r.backup) console.log(`Đã sao lưu trước khi chuyển: ${r.backup}.`);
  for (const s of r.schools) {
    const cells = Object.entries(s.tables).map(([t, n]) => `${t} ${n.before}→${n.after}`);
    console.log(
      `${s.name} (${s.school}): ${cells.join(', ')}${s.lessonsMissing ? `, ${s.lessonsMissing} lesson thiếu bài` : ''}`,
    );
    for (const e of s.errors) console.log(`  Lỗi: ${e}`);
  }
  console.log(r.ok ? 'Số dòng khớp ở mọi trường.' : 'Có dòng chưa chuyển được (xem lỗi bên trên).');
  if (!r.ok) process.exit(1);
} else if (cmd === 'chuyen-32') {
  const r = await call('POST', '/sys/convert32');
  if (r.backup) console.log(`Đã sao lưu trước khi chuyển: ${r.backup}.`);
  else console.log('Đã chuyển từ trước: chỉ kiểm lại, không sao lưu.');
  for (const p of r.parts) {
    const cells = Object.entries(p.tables).map(
      ([t, n]) =>
        `${t} ${n.before}→${n.after}${n.added ? ` (+${n.added})` : ''}${n.fixed ? ` (sửa ${n.fixed})` : ''}`,
    );
    console.log(`${p.name} (${p.scope}): ${cells.join(', ')}`);
    for (const e of p.errors) console.log(`  Lỗi: ${e}`);
  }
  console.log(r.ok ? 'Số dòng khớp, dữ liệu hợp lệ ở mọi phần.' : 'Có lỗi (xem bên trên).');
  if (!r.ok) process.exit(1);
} else {
  console.error(USE);
  process.exit(1);
}

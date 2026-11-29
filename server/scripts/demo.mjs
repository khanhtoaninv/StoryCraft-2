// Nạp dữ liệu demo theo tình huống vào máy chủ đang chạy trên máy (`npm run dev:server` trước).
// Dùng: `npm run demo -- buoc 3` (nạp tới bước 3), `npm run demo -- tong` (cả 5 bước), `npm run demo` (liệt kê).
// Mỗi lần nạp xóa demo cũ rồi dựng lại. Thêm `--url <địa chỉ>` nếu máy chủ không ở cổng 8787.
// "Demo tổng" là bước 5 (như nút ở màn đăng nhập, `DemoPanel.tsx`); bước 6 là diễn tập (trường trống).
const TOTAL = 5;
const args = process.argv.slice(2);
const urlAt = args.indexOf('--url');
const base = urlAt >= 0 ? args[urlAt + 1] : 'http://127.0.0.1:8787';
const api = (method, body) =>
  fetch(`${base}/api/v1/dev/demo`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
let info;
try {
  info = await (await api('GET')).json();
} catch {
  console.error(`Không gọi được máy chủ ở ${base}. Chạy "npm run dev:server" trước.`);
  process.exit(1);
}
if (!info.steps) {
  console.error('Máy chủ không mở đường demo (cần chạy trên máy, DEV_TOOLS=1).');
  process.exit(1);
}
const cmd = args[0];
if (cmd !== 'buoc' && cmd !== 'tong') {
  console.log('Các bước demo (npm run demo -- buoc N, hoặc npm run demo -- tong):');
  for (const s of info.steps) console.log(`  ${s.step}. ${s.title}\n     ${s.note}`);
  process.exit(0);
}
const step = cmd === 'tong' ? TOTAL : Number(args[1]);
if (!Number.isInteger(step) || step < 1 || step > info.steps.length) {
  console.error(`Bước phải từ 1 đến ${info.steps.length}.`);
  process.exit(1);
}
const res = await api('POST', { step });
if (!res.ok) {
  console.error(`Máy chủ trả lỗi ${res.status}: ${await res.text()}`);
  process.exit(1);
}
const d = await res.json();
console.log(`Đã nạp demo tới bước ${d.step}: ${d.title}. Mật khẩu chung: ${d.password}`);
if (d.school) console.log(`Trường: ${d.school.name} (${d.school.id})`);
for (const a of d.accounts) console.log(`  ${a.email.padEnd(24)} ${a.role} - ${a.name}`);
// Học sinh không có tài khoản, không PIN: vào buổi Live bằng mã buổi + chọn tên.
for (const k of d.classes)
  console.log(
    `  Lớp ${k.name} (${k.teacher}), ${k.students.length} học sinh: ${k.students.map((s) => s.name).join(', ')}`,
  );
if (d.classes.length) console.log('Học sinh vào buổi bằng mã buổi (giáo viên mở buổi Live) rồi chọn tên.');
for (const p of d.invited ?? []) console.log(`Lời mời chờ nhận: ${p.email ?? p.name ?? ''}`);

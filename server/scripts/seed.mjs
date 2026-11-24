// Nạp dữ liệu thử vào máy chủ đang chạy trên máy (`npm run dev:server` trước): 2 trường, đủ 4 vai trò,
// lớp 3A có 5 học sinh. Chạy lại không tạo trùng. Dùng: `npm run seed:server [-- --url <địa chỉ>]`.
const arg = (name, def) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : def;
};
const base = arg('--url', 'http://127.0.0.1:8787');
let res;
try {
  res = await fetch(`${base}/api/v1/dev/seed`, { method: 'POST' });
} catch {
  console.error(`Không gọi được máy chủ ở ${base}. Chạy "npm run dev:server" trước.`);
  process.exit(1);
}
if (!res.ok) {
  console.error(`Máy chủ trả lỗi ${res.status}: ${await res.text()}`);
  process.exit(1);
}
const d = await res.json();
console.log(`Đã nạp dữ liệu thử. Mật khẩu chung: ${d.password}`);
console.log(`Quản trị hệ thống: ${d.sysAdmin}`);
for (const s of d.schools) {
  console.log(`\n${s.name} (${s.id})`);
  for (const [role, email] of Object.entries(s.users)) console.log(`  ${role.padEnd(13)} ${email}`);
  console.log(`  Lớp 3A (học sinh vào bằng mã buổi khi giáo viên bắt đầu buổi):`);
  for (const st of s.students) console.log(`    ${st.name.padEnd(16)} PIN ${st.pin}`);
}

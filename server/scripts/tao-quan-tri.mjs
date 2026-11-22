// Tạo tài khoản quản trị hệ thống đầu tiên (KIEN-TRUC.md 6.3). Máy chủ phải đang chạy.
// Dùng: `npm run tao-quan-tri -- <email> [--url <địa chỉ>] [--token <mã>]`.
// Mã mặc định trên máy là "dev-local" (wrangler.toml); môi trường thật đặt BOOTSTRAP_TOKEN riêng.
import { createInterface } from 'node:readline';

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args.splice(i, 2)[1] : def;
};
const base = opt('--url', 'http://127.0.0.1:8787');
const token = opt('--token', process.env.BOOTSTRAP_TOKEN ?? 'dev-local');
const email = args[0];
if (!email) {
  console.error('Thiếu email. Dùng: npm run tao-quan-tri -- <email>');
  process.exit(1);
}

/** Hỏi một dòng; `hidden` thì không hiện chữ gõ (mật khẩu). */
function ask(question, hidden = false) {
  return new Promise((resolve) => {
    const rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: !!process.stdin.isTTY,
    });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
        else if (!s.includes('\n')) rl.output.write('*');
      };
    }
    rl.question(question, (a) => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(a);
    });
  });
}

const name = (await ask('Họ tên (Enter để bỏ qua): ')).trim();
const password = process.env.SC_PASSWORD ?? (await ask('Mật khẩu (ít nhất 8 ký tự): ', true));
if (!process.env.SC_PASSWORD && (await ask('Nhập lại mật khẩu: ', true)) !== password) {
  console.error('Hai lần nhập mật khẩu không khớp.');
  process.exit(1);
}
let res;
try {
  res = await fetch(`${base}/api/v1/bootstrap`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token, email, name, password }),
  });
} catch {
  console.error(`Không gọi được máy chủ ở ${base}. Chạy "npm run dev:server" trước.`);
  process.exit(1);
}
const d = await res.json().catch(() => ({}));
if (!res.ok) {
  console.error(d.message ?? `Lỗi ${res.status}`);
  process.exit(1);
}
console.log(
  d.created
    ? `Đã tạo quản trị hệ thống ${email}.`
    : `Đã cấp quyền quản trị hệ thống và đặt lại mật khẩu cho ${email}.`,
);

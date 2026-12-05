// Chạy máy chủ thử trên máy (cổng 8787). Tắt kho truy vết cục bộ của wrangler (`X_LOCAL_OBSERVABILITY=false`):
// kho đó ghi mọi yêu cầu và phình hàng trăm MB, làm các màn tải chậm dần (0.13.16).
import { spawn } from 'node:child_process';
const args = ['wrangler', 'dev', '--config', 'server/wrangler.toml', '--ip', '127.0.0.1', '--port', '8787', ...process.argv.slice(2)];
const p = spawn('npx', args, {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, X_LOCAL_OBSERVABILITY: 'false' },
});
p.on('exit', (code) => process.exit(code ?? 0));

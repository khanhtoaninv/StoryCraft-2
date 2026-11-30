import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Số phiên bản của app lấy từ package.json, hiển thị ở thanh trên.
const pkgPath = fileURLToPath(new URL('./package.json', import.meta.url));
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as { version: string };

// Số phiên bản chỉ được đọc lúc nạp cấu hình, nên máy chủ dev tự khởi động lại khi package.json đổi.
const restartOnPackageJson: Plugin = {
  name: 'restart-on-package-json',
  apply: 'serve',
  configureServer(server) {
    const onFile = (file: string) => {
      if (resolve(file) === resolve(pkgPath)) void server.restart();
    };
    // `add`: git có thể xóa rồi tạo lại tệp.
    server.watcher.on('change', onFile).on('add', onFile);
  },
};

// Thư mục máy chủ dev không theo dõi: phiên làm việc khác (`.claude/worktrees`) và dữ liệu của wrangler. Theo dõi
// chúng làm app mở rất chậm. So theo đường dẫn tính từ gốc dự án, vì gốc của một phiên cũng nằm trong `.claude`.
const rootDir = fileURLToPath(new URL('.', import.meta.url));
const unwatched = /^(\.claude|\.wrangler|server\/\.wrangler)(\/|$)/;
const ignored = (path: string) => unwatched.test(relative(rootDir, path).replaceAll('\\', '/'));

// Máy chủ thử (`npm run dev:server`, mốc 8 đợt 4): app gọi `/api` cùng gốc, Vite chuyển sang wrangler.
const api = { '/api': { target: 'http://127.0.0.1:8787', ws: true } };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), restartOnPackageJson],
  // strictPort: cổng đang bận thì báo lỗi, không âm thầm đổi sang cổng khác.
  server: { proxy: api, strictPort: true, watch: { ignored: [ignored] } },
  preview: { proxy: api },
  test: { include: ['src/**/*.test.ts', 'src/**/*.test.tsx'], environment: 'node' },
});

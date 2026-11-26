import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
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

// Máy chủ thử (`npm run dev:server`, mốc 8 đợt 4): app gọi `/api` cùng gốc, Vite chuyển sang wrangler.
const api = { '/api': { target: 'http://127.0.0.1:8787', ws: true } };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react(), restartOnPackageJson],
  // strictPort: cổng đang bận thì báo lỗi, không âm thầm đổi sang cổng khác.
  server: { proxy: api, strictPort: true },
  preview: { proxy: api },
  test: { include: ['src/**/*.test.ts', 'src/**/*.test.tsx'], environment: 'node' },
});

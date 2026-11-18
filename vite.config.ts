import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Số phiên bản của app lấy từ package.json, hiển thị ở thanh trên.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as {
  version: string;
};

// Máy chủ thử (`npm run dev:server`, mốc 8 đợt 4): app gọi `/api` cùng gốc, Vite chuyển sang wrangler.
const api = { '/api': { target: 'http://127.0.0.1:8787', ws: true } };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [react()],
  server: { proxy: api },
  preview: { proxy: api },
  test: { include: ['src/**/*.test.ts', 'src/**/*.test.tsx'], environment: 'node' },
});

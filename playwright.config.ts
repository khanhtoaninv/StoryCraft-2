import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Môi trường đám mây có sẵn Chromium khác bản; CI thường dùng `playwright install`.
const local = '/opt/pw-browsers/chromium';
const executablePath = process.env.PW_CHROMIUM ?? (existsSync(local) ? local : undefined);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  reporter: [['list']],
  // Bộ chạy song song làm máy chủ thử chậm: hạn chờ mỗi `expect` 10 s (mặc định 5 s) để bớt ca chập chờn.
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: { executablePath, args: ['--no-sandbox'] },
  },
  webServer: [
    {
      command: 'npm run build && npm run preview',
      url: 'http://localhost:4173',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    // Máy chủ thử (mốc 8 đợt 4): kiểm màn thử #/thu/gv, #/thu/hs. Dữ liệu giả lập ở .wrangler/e2e.
    {
      command: 'npm run dev:server -- --persist-to .wrangler/e2e',
      url: 'http://127.0.0.1:8787/api/thu/ping',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});

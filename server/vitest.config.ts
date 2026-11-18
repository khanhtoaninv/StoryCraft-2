// Kiểm máy chủ thử (mốc 8 đợt 4): `npm run test:server`. Mỗi tệp tự chạy `wrangler dev` riêng
// (cổng riêng, dữ liệu giả lập trong thư mục tạm), nên chạy tuần tự.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    include: ['server/test/**/*.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 60_000,
    hookTimeout: 120_000,
  },
});

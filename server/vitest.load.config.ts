// Kiểm tải máy chủ thử (mốc 8 đợt 5): `npm run test:load`. Chạy `wrangler dev` riêng (cổng 8793),
// lâu hơn kiểm máy chủ thường (có ca mất mạng 30 giây), nên tách khỏi `npm run test:server`.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: fileURLToPath(new URL('..', import.meta.url)),
  test: {
    include: ['server/test/**/*.load.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});

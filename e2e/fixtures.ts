// Dùng chung cho mọi kiểm trình duyệt: `test` của Playwright cộng một bước kiểm tự chạy sau mỗi kiểm.
// Mốc 8 đợt 3 #1: bài kiểm nào sửa bài qua hàm chỉnh sửa trung tâm thì gói thay đổi sinh ra phải phát
// lại được: áp lên bản lúc mở bài ra đúng bản cuối (KIEN-TRUC mục 5.1).
import { appendFileSync, mkdirSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

export { expect };
export type { Locator, Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

/** Nơi ghi số liệu kiểm phát lại (mỗi kiểm một dòng), để đếm khi báo kết quả. */
export const REPLAY_LOG = 'test-results/dot3-phat-lai.jsonl';

export const test = base.extend<{ replayCheck: void }>({
  replayCheck: [
    async ({ page }, use, info) => {
      await use();
      // Kiểm đã đỏ vì lý do khác thì không chồng thêm lỗi.
      if (info.status !== info.expectedStatus) return;
      let r: { packs: number; ok: boolean } | null;
      try {
        r = await page.evaluate(() => (window as any).__sc?.syncCheck?.() ?? null);
      } catch {
        return; // trang đã đóng
      }
      if (!r || r.packs === 0) return;
      try {
        mkdirSync('test-results', { recursive: true });
        appendFileSync(
          REPLAY_LOG,
          JSON.stringify({ test: `${info.file}:${info.title}`, ...r }) + '\n',
        );
      } catch {
        /* chỉ là số liệu */
      }
      expect(r.ok, `phát lại ${r.packs} gói thay đổi phải ra đúng bản cuối`).toBe(true);
    },
    { auto: true },
  ],
});

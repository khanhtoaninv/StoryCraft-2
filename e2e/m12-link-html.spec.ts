// Bước 11 chuẩn UX (SPEC §11.8): HTML lưu theo bản đang sửa. HTML "Đổi tệp" đổi gói khi áp dụng; màn xem hiện khung.
/* eslint-disable @typescript-eslint/no-explicit-any -- đọc danh sách mục qua máy chủ */
import { strToU8, zipSync } from 'fflate';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { exitToLibrary } from './leaveKit';
import { as, freshSchool, loginPage } from './m11Kit';

async function home(page: Page, email: string) {
  await loginPage(page, email);
  await page.goto('about:blank');
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create')).toBeVisible();
}
const mine = async (email: string) => {
  const gv = await as(email);
  const list = (await gv.get('/lib/mine')) as any[];
  await gv.dispose();
  return list;
};

const html = (text: string) => Buffer.from(`<!doctype html><meta charset="utf-8"><p>${text}</p>`);

test('HTML: "Đổi tệp" đặt gói mới chưa áp dụng; "Thoát" thì bài dùng gói mới', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('sl-file').setInputFiles({
    name: 'Bai cu.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync({ 'index.html': strToU8('<p>cũ</p>') })),
  });
  await page.getByTestId('res-edit-open').click();
  await expect(page.getByTestId('web-pack')).toContainText('index.html');
  await page.getByTestId('edit-replace-file').setInputFiles({
    name: 'moi.html',
    mimeType: 'text/html',
    buffer: html('mới'),
  });
  await expect(page.getByTestId('web-reading')).toContainText('Tệp mở bài: moi.html');
  await page.getByTestId('web-pack-use').click();
  await expect(page.getByTestId('web-pack')).toContainText('moi.html');
  await expect(page.getByTestId('web-pack-new')).toBeVisible();
  // Gói mới chưa áp dụng thì chưa xem thử được.
  await expect(page.getByTestId('edit-teach')).toBeDisabled();
  await expect(page.getByTestId('edit-state')).toContainText('Thoát để áp dụng');
  await exitToLibrary(page);
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  const sl = (await mine(s.teacher.email)).find((x) => x.kind === 'storyline');
  const gv = await as(s.teacher.email);
  const detail = (await gv.get(`/lib/items/${sl.id}`)) as any;
  await gv.dispose();
  expect(detail.entry).toBe('moi.html');
  await expect(page.frameLocator('[data-testid="web-frame"]').locator('p')).toHaveText('mới');
});

// Bước 11 chuẩn UX (SPEC §11.8): Link, HTML lưu theo bản đang sửa. Link mới vào thẳng màn sửa, để trống rồi "Thoát"
// thì hỏi bỏ bài; Link sửa địa chỉ, tự lưu, "Thoát" áp dụng; HTML "Đổi tệp" đổi gói khi áp dụng; màn xem hiện khung.
/* eslint-disable @typescript-eslint/no-explicit-any -- đọc danh sách mục qua máy chủ */
import { strToU8, zipSync } from 'fflate';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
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

test('Link mới vào thẳng màn sửa; để trống rồi "Thoát" thì hỏi bỏ bài, bỏ thì không còn bài', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-link').click();
  await expect(page.getByTestId('web-edit')).toBeVisible();
  await expect(page.getByTestId('web-url')).toHaveValue('');
  // Chờ thẻ này giữ khóa sửa (ô mở khóa); bấm Thoát sớm hơn thì rời màn thẳng, không hỏi.
  await expect(page.getByTestId('web-url')).toBeEnabled();
  // Chưa có link thì chưa xem thử được.
  await expect(page.getByTestId('edit-teach')).toBeDisabled();
  await page.getByTestId('edit-exit').click();
  const dlg = page.getByRole('alertdialog');
  await expect(dlg).toContainText('Bài mới chưa có link');
  await dlg.getByRole('button', { name: 'Bỏ bài' }).click();
  await expect(page).toHaveURL(/#\/kho\/cua-toi$/);
  expect((await mine(s.teacher.email)).filter((x) => x.kind === 'link')).toEqual([]);
});

test('Link: địa chỉ sai chưa áp dụng được; đúng thì "Thoát" áp dụng, màn xem hiện địa chỉ', async ({
  page,
}) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('lib-create').click();
  await page.getByTestId('lib-create-link').click();
  await page.getByTestId('edit-title').fill('Wordwall: Animals');
  await page.getByTestId('web-url').fill('wordwall');
  await expect(page.getByTestId('web-url-bad')).toBeVisible();
  await expect(page.getByTestId('edit-state')).toContainText('Thoát để áp dụng');
  await page.getByTestId('edit-exit').click();
  const dlg = page.getByRole('alertdialog');
  await expect(dlg).toContainText('Link chưa đúng');
  await dlg.getByRole('button', { name: 'Ở lại sửa' }).click();
  await page.getByTestId('web-url').fill('https://wordwall.net/vi/resource/2');
  await expect(page.getByTestId('edit-teach')).toBeEnabled();
  await page.getByTestId('edit-exit').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await expect(page.getByTestId('web-link-url')).toHaveText('https://wordwall.net/vi/resource/2');
  const link = (await mine(s.teacher.email)).find((x) => x.kind === 'link');
  expect(link).toMatchObject({ title: 'Wordwall: Animals' });
});

const html = (text: string) => Buffer.from(`<!doctype html><meta charset="utf-8"><p>${text}</p>`);

test('HTML: "Đổi tệp" đặt gói mới chưa áp dụng; "Thoát" thì bài dùng gói mới', async ({ page }) => {
  const s = await freshSchool();
  await home(page, s.teacher.email);
  await page.getByTestId('sl-file').setInputFiles({
    name: 'Bai cu.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from(zipSync({ 'index.html': strToU8('<p>cũ</p>') })),
  });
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
  await page.getByTestId('edit-exit').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  const sl = (await mine(s.teacher.email)).find((x) => x.kind === 'storyline');
  const gv = await as(s.teacher.email);
  const detail = (await gv.get(`/lib/items/${sl.id}`)) as any;
  await gv.dispose();
  expect(detail.entry).toBe('moi.html');
  await expect(page.frameLocator('[data-testid="web-frame"]').locator('p')).toHaveText('mới');
});

// Thư viện: mọi thẻ có ô tick, ô tick chọn hết trang, ô thao tác với mục chọn, chia trang 25 / 50 / 100,
// nút "+ Thư mục" và "+ Tạo" ở đầu trang.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

test('chọn nhiều, chọn hết trang, xóa hàng loạt, chia trang', async ({ page }) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const ids: string[] = [];
  for (let i = 0; i < 27; i++)
    ids.push(
      ((await gv.post('/lib/items', { kind: 'link', title: `Mục ${i}`, url: 'https://example.com/x' })) as any)
        .id,
    );
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  const items = page.getByTestId('kho-item');
  await expect(items).toHaveCount(25);
  await expect(page.getByTestId('lib-pick')).toHaveCount(25);
  await expect(page.getByTestId('lib-page-size')).toHaveValue('25');
  await expect(page.getByTestId('lib-bulk')).toBeDisabled();
  // Chọn hết trang.
  await page.getByTestId('lib-pick-all').check();
  await expect(page.getByTestId('lib-bulk')).toContainText('Đã chọn 25 mục');
  await page.getByTestId('lib-pick-all').uncheck();
  await expect(page.getByTestId('lib-bulk')).toBeDisabled();
  // Sang trang 2: còn 2 mục, bỏ chọn khi đổi trang.
  await page.getByTestId('lib-pick-all').check();
  await page.getByTestId('lib-next').click();
  await expect(items).toHaveCount(2);
  await expect(page.getByTestId('lib-bulk')).toBeDisabled();
  // Xóa cả trang 2 bằng ô thao tác.
  await page.getByTestId('lib-pick-all').check();
  await page.getByTestId('lib-bulk').selectOption('delete');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa 2 mục' }).click();
  await expect(page.getByTestId('lib-pager')).toHaveCount(0);
  await expect(items).toHaveCount(25);
  // 50 mục mỗi trang.
  await page.getByTestId('lib-page-size').selectOption('50');
  await expect(items).toHaveCount(25);
});

test('đầu trang có "+ Thư mục" và "+ Tạo"', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await expect(page.getByTestId('lib-create-folder')).toHaveText('+ Thư mục');
  await expect(page.getByTestId('lib-create-open')).toHaveText('+ Tạo');
  await page.getByTestId('lib-create-open').click();
  await expect(page.getByTestId('lib-create-audio')).toBeVisible();
});

test('"+ Tạo" ở Thư viện: giáo viên và Học vụ đều thấy đủ 8 loại', async ({ page }) => {
  const s = await freshSchool();
  const kinds = ['course', 'storyline', 'audio', 'video', 'image', 'pdf', 'reading', 'maptour'];
  for (const email of [s.teacher.email, 'hocvu@thu.local']) {
    await loginPage(page, email);
    await page.goto('/#/kho/cua-toi');
    await page.getByTestId('lib-create-open').click();
    for (const k of kinds) await expect(page.getByTestId(`lib-create-${k}`)).toBeVisible();
    await page.reload();
  }
});

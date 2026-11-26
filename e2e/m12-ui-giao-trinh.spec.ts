// 0.12.36 (sửa UI mốc 12 đợt 5): Kho giáo trình hai cột; trang cao một màn; chọn lesson hiện set; tìm theo mã.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, loginPage } from './m11Kit';
import { expectNoOverflow } from './m12UiKit';

test.use({ viewport: { width: 1280, height: 820 } });

test('cây bên trái, chi tiết bên phải, trang không dài quá một màn', async ({ page }) => {
  const hv = await as('hocvu@thu.local');
  const all = (await hv.get('/curricula')) as any[];
  await hv.dispose();
  const cur = all.find((c) => c.units.some((u: any) => u.lessons.length && u.codes?.[0]));
  test.skip(!cur, 'chưa có giáo trình có bài');
  const unit = cur.units.find((u: any) => u.lessons.length && u.codes?.[0]);
  await loginPage(page, 'hocvu@thu.local');
  await page.goto(`/#/giao-trinh?gt=${cur.id}&muc=g`);
  await expect(page.getByTestId('gt-tree')).toBeVisible();
  await expect(page.getByTestId('gt-users-list')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(900);
  await page.getByTestId('gt-search').fill(unit.codes[0]);
  await page.getByTestId('gt-node-lesson').first().click();
  await expect(page.getByTestId('gt-detail-code')).toHaveText(unit.codes[0]);
  await expect(page).toHaveURL(/muc=l\./);
  await expectNoOverflow(page, '[data-testid="gt-pane"]');
});

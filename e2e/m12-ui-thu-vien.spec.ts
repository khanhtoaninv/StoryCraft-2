// 0.12.35 (sửa UI mốc 12 đợt 4), Thư viện bản khóa / tag / set: ảnh đại diện theo loại, ngăn xem, trang Chi
// tiết tài nguyên ("Đang dùng ở", chế độ hiển thị), xem dạng hàng.
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

test('thẻ có ảnh theo loại; "Xem" mở ngăn, "Chi tiết" mở trang của mục', async ({ page }) => {
  await loginPage(page, 'hocvu@thu.local');
  await page.goto('/#/kho');
  // Link và HTML mở thẳng trang chi tiết, không qua ngăn xem.
  const first = page
    .locator('[data-testid="kho-item"]:not([data-kind="link"]):not([data-kind="storyline"])')
    .first();
  await first.or(page.getByText(/Chưa có mục nào/)).waitFor();
  test.skip(!(await first.count()), 'thư viện trống');
  await expect(first.locator('.kho-card__cover svg')).toBeVisible();
  await first.getByTestId('kho-open').click();
  await expect(page.getByTestId('lib-drawer')).toBeVisible();
  await page.getByTestId('lib-detail').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await expect(page.getByTestId('res-vis-public')).toBeEnabled();
});

test('giáo viên: mục của mình đang khóa, mở khóa ở trang Chi tiết; xem dạng hàng', async ({
  page,
}) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const title = `Link riêng ${Math.random().toString(36).slice(2, 8)}`;
  await gv.post('/lib/items', { kind: 'link', title, url: 'https://example.com/a' });
  await gv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho/cua-toi');
  await page.getByTestId('lib-view').click();
  await expect(page.getByTestId('kho-list')).toHaveAttribute('data-view', 'list');
  const card = page.getByTestId('kho-item').filter({ hasText: title });
  // Link đã chuyển sang màn xem chung (§11.8): bấm thẻ là vào màn xem; thẻ "Chia sẻ" có nút khóa.
  await card.getByTestId('kho-open').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await page.getByRole('tab', { name: 'Chia sẻ' }).click();
  await expect(page.getByTestId('res-visibility')).toContainText('Riêng tư');
  await page.getByTestId('res-visibility').getByTestId('lib-lock').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Chia sẻ' }).click();
  await expect(page.getByTestId('res-visibility')).toContainText('Công khai');
});

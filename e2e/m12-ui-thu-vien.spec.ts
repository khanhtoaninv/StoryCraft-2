// 0.12.35 (sửa UI mốc 12 đợt 4), Thư viện bản khóa / tag / set: ảnh đại diện theo loại, ngăn xem, trang Chi
// tiết tài nguyên ("Đang dùng ở", chế độ hiển thị), xem dạng hàng.
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

test('thẻ có ảnh theo loại; bấm thẻ mở trang chi tiết của mục', async ({ page }) => {
  await loginPage(page, 'hocvu@thu.local');
  await page.goto('/#/kho');
  // Mọi loại mở thẳng trang chi tiết (§11.8, không còn ngăn xem). Tự tải một PDF để chắc có mục.
  const name = `Ngan-xem-${Math.random().toString(36).slice(2, 8)}`;
  await page.getByTestId('lib-file').setInputFiles({
    name: `${name}.pdf`,
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 1 0 obj<</Type/Catalog>>endobj trailer<</Root 1 0 R>> %%EOF'),
  });
  // Từ 0.13.11 PDF tải lên mở thẳng màn sửa; về Thư viện để thấy thẻ.
  await expect(page).not.toHaveURL(/#\/kho\/?$/);
  await page.goto('/#/kho/cua-toi');
  const first = page
    .locator('[data-testid="kho-item"][data-kind="pdf"]')
    .filter({ hasText: name })
    .first();
  await expect(first).toBeVisible();
  await expect(first.locator('.kho-card__cover svg')).toBeVisible();
  await first.getByTestId('kho-open').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await page.getByRole('tab', { name: 'Chia sẻ' }).click();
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

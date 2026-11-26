// 0.12.35 (sửa UI mốc 12 đợt 4): hàng lọc theo chế độ hiển thị, ảnh đại diện theo loại, trang Chi tiết tài
// nguyên ("Đang dùng ở", chế độ hiển thị, trình duyệt).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

test('thẻ có ảnh theo loại; bấm thẻ mở Chi tiết, "Đang dùng ở" khớp số trên thẻ', async ({
  page,
}) => {
  await loginPage(page, 'hocvu@thu.local');
  await page.goto('/#/kho');
  const first = page.getByTestId('kho-item').first();
  await first.or(page.getByText(/Chưa có mục nào/)).waitFor();
  test.skip(!(await first.count()), 'thư viện trống');
  await expect(first.locator('.kho-card__cover svg')).toBeVisible();
  const used = page.getByTestId('kho-item').filter({ has: page.getByTestId('kho-lessons') });
  const card = (await used.count()) ? used.first() : first;
  const n = Number(
    (await card.getByTestId('kho-lessons').allTextContents())[0]?.match(/\d+/)?.[0] ?? 0,
  );
  await card.getByTestId('kho-open').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await expect(page.getByTestId('res-lesson')).toHaveCount(n);
  await expect(page.getByTestId('res-vis-public')).toBeEnabled();
});

test('giáo viên: mục của mình lọc "Riêng tư", trình duyệt ở Chi tiết thì thành "Chờ duyệt"', async ({
  page,
}) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const title = `Link riêng ${Math.random().toString(36).slice(2, 8)}`;
  await gv.post('/lib/items', { kind: 'link', title, url: 'https://example.com/a' });
  await gv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho');
  await page.getByTestId('lib-vis-private').click();
  const card = page.getByTestId('kho-item').filter({ hasText: title });
  await card.getByTestId('kho-open').click();
  await expect(page.getByTestId('res-vis-public')).toBeDisabled();
  await page.getByTestId('res-submit').click();
  await expect(page.getByTestId('res-visibility')).toContainText('Chờ duyệt');
  await page.goto('/#/kho');
  await page.getByTestId('lib-vis-pending').click();
  await expect(page.getByTestId('kho-item').filter({ hasText: title })).toHaveCount(1);
});

// Course thử nghiệm nạp sẵn trong app (mốc 0–6): có ngay ở lần mở đầu, xóa rồi không tự nạp lại.
import { expect, test } from '@playwright/test';
import { confirmIn } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

test('lần đầu mở app đã có sẵn course thử nghiệm; mở được, mọi slide vẽ không lỗi', async ({
  page,
}) => {
  // Giả làm người dùng thật (không phải WebDriver) để app tự nạp course.
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'webdriver', { get: () => false }),
  );
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/');
  const item = page.getByTestId('course-item');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('Course thử nghiệm');
  await item.getByRole('button').first().click();
  await expect(page.getByTestId('canvas')).toBeVisible();
  const rows = page.getByTestId('slide-row');
  const n = await rows.count();
  expect(n).toBeGreaterThan(5);
  // Mở lần lượt từng slide (kể cả scene thu gọn mặc định không có): không có lỗi, có nội dung.
  for (let i = 0; i < n; i++) {
    await rows.nth(i).click();
    await expect(page.getByTestId('canvas').locator('[data-oid]').first()).toBeVisible();
  }
  expect(errors.filter((e) => !/ERR_TUNNEL|Failed to load resource/.test(e))).toEqual([]);
});

test('xóa course thử nghiệm rồi tải lại: không tự nạp lại; nút "Thêm course thử nghiệm" nạp lại', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'webdriver', { get: () => false }),
  );
  await page.goto('/');
  const item = page.getByTestId('course-item');
  await expect(item).toHaveCount(1);
  await item.getByRole('button', { name: 'Xóa', exact: true }).click();
  await confirmIn(page, 'Xóa');
  await expect(item).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Chưa có course nào')).toBeVisible();
  await expect(item).toHaveCount(0);
  await page.getByTestId('add-demo').click();
  await expect(item).toHaveCount(1);
  await page.getByTestId('add-demo').click();
  await expect(item).toHaveCount(2);
  await expect(item.filter({ hasText: '(bản mới)' })).toHaveCount(1);
});

test('khi chạy kiểm tự động (WebDriver) danh sách bắt đầu rỗng', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Chưa có course nào')).toBeVisible();
});

test('slide "Âm thanh theo thứ tự": bấm nút mở lớp phủ Nền, Hotspot cộng điểm, nút loa phát', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'webdriver', { get: () => false }),
  );
  await page.goto('/');
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await page.getByTestId('slide-row').filter({ hasText: 'Âm thanh theo thứ tự' }).click();
  await page.getByTestId('preview-btn').click();
  const frame = page.getByTestId('play-frame');
  await frame.locator('[data-type="hotspot"]').click();
  await frame.locator('[data-type="hotspot"]').click();
  await expect(frame).toContainText('điểm = 2');
  await frame.getByRole('button', { name: 'Nghe' }).first().click();
  await expect(frame.getByRole('button', { name: 'Dừng âm' })).toHaveCount(1);
  await frame.getByRole('button', { name: 'Dừng âm' }).click();
  await frame.getByText('Mở lớp phủ (Nền)').click();
  await expect(frame.locator('[data-type="backdrop"]')).toHaveCount(1);
  await expect(frame).toContainText('tấm che chặn bấm');
});

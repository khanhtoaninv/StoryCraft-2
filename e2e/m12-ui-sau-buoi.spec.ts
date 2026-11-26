// 0.12.38 (sửa UI mốc 12 đợt 7): trang Sau buổi: một bảng mỗi em một hàng, Lưu nháp / Chốt thấy không cần cuộn,
// nhận xét ngắn lưu lại được, "Chia sẻ ảnh" tạo tệp PNG.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

test.use({ viewport: { width: 1280, height: 820 } });

test('điểm danh, bài về nhà, nhận xét trên cùng một hàng; chốt thấy ngay; ảnh PNG', async ({
  page,
}) => {
  const s = await freshSchool(['An', 'Bình']);
  const list = (await sessionsOn(s, [-1])) as any[];
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await page.getByTestId('panel-late').click();
  await page.getByRole('button', { name: 'Ghi sổ buổi này' }).last().click();
  await expect(page.getByTestId('session-after-page')).toBeVisible();
  await expect(page.getByTestId('after-close')).toBeInViewport();
  const row = page.getByTestId('after-row').filter({ hasText: 'An' }).first();
  await expect(page.getByTestId('after-row')).toHaveCount(2);
  await row.getByRole('button', { name: 'Có mặt', exact: true }).click();
  await row.getByTestId('hw-row').getByRole('button', { name: 'Đã làm', exact: true }).click();
  await row.getByTestId('after-comment').fill('Phát âm tốt');
  await row.getByTestId('after-comment').blur();
  await page.reload();
  await expect(row).toHaveAttribute('data-state', 'present');
  await expect(row.getByTestId('after-comment')).toHaveValue('Phát âm tốt');
  await page.evaluate(() => Object.assign(navigator, { canShare: undefined }));
  const download = page.waitForEvent('download');
  await row.getByTestId('more').click();
  await row.getByTestId('after-share').click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
});

// 0.12.38 (sửa UI mốc 12 đợt 7): tab Hoạt động, Báo cáo (trang "Sau buổi" cũ): một bảng mỗi em một hàng, Lưu nháp / Chốt thấy không cần cuộn,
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
  await page.getByRole('tab', { name: 'Hoạt động' }).click(); // mở tab ghi sổ của buổi quá giờ thì hỏi ghi sổ bù
  await page.getByRole('button', { name: 'Ghi sổ buổi này' }).last().click();
  await expect(page.getByTestId('tab-activity')).toBeVisible();
  await page.getByRole('tab', { name: 'Báo cáo' }).click();
  await expect(page.getByTestId('after-close')).toBeInViewport();
  await page.getByRole('tab', { name: 'Hoạt động' }).click();
  const row = page.getByTestId('after-row').filter({ hasText: 'An' }).first();
  await expect(page.getByTestId('after-row')).toHaveCount(2);
  await row.getByRole('button', { name: 'Có mặt', exact: true }).click();
  await row.getByTestId('hw-row').getByRole('button', { name: 'Đã làm', exact: true }).click();
  await row.getByTestId('after-comment').fill('Phát âm tốt');
  await row.getByTestId('after-comment').blur();
  await row.getByTestId('class-score').fill('8');
  await row.getByTestId('class-score').blur();
  await row.getByTestId('hw-score').fill('7,5');
  await row.getByTestId('hw-score').blur();
  await page.reload();
  await page.getByRole('tab', { name: 'Hoạt động' }).click();
  await expect(row).toHaveAttribute('data-state', 'present');
  await expect(row.getByTestId('after-comment')).toHaveValue('Phát âm tốt');
  await expect(row.getByTestId('class-score')).toHaveValue('8');
  await expect(row.getByTestId('hw-score')).toHaveValue('7.5');
  await page.evaluate(() => Object.assign(navigator, { canShare: undefined }));
  const download = page.waitForEvent('download');
  await row.getByTestId('more').click();
  await row.getByTestId('after-share').click();
  expect((await download).suggestedFilename()).toMatch(/\.png$/);
});

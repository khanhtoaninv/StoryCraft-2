// 0.12.37 (sửa UI mốc 12 đợt 6): 3 thẻ buổi gần nhất và thẻ dang dở hiện ngay; Trang buổi bốn tab,
// 2, "Bắt đầu buổi" ở trên; chế độ buổi là nút chia đoạn; hộp giáo trình có ô tìm và dòng chọn; tải lên sản phẩm.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

test.use({ viewport: { width: 1280, height: 820 } });

/** Ảnh PNG 1 × 1. */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWMjWwAAAABJRU5ErkJggg==',
  'base64',
);

test('trang lớp: thấy ngay các thẻ buổi gần nhất, thẻ dang dở, buổi kế tiếp được tô', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const list = await sessionsOn(s, [-3, -2, -1, 2]);
  const gv = await as(s.teacher.email);
  for (const x of list.slice(0, 3) as any[])
    await gv.post(`/schools/${s.sid}/classes/${s.classId}/sessions/${x.id}/late`, {});
  await gv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await expect(page.getByTestId('brief-card')).toHaveCount(3);
  await expect(page.getByTestId('brief-partial')).toContainText('chưa chốt');
  await expect(page.getByTestId('journey-next')).toBeVisible();
});

test('Trang buổi: bốn tab, nút Bắt đầu trong màn đầu, hai danh sách thả, sản phẩm tải lên', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const list = (await sessionsOn(s, [0])) as any[];
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await expect(page.getByTestId('panel-start')).toBeInViewport();
  await expect(page.getByTestId('session-panel').getByRole('tab')).toHaveText([
    'Thông tin',
    'Bài giảng',
    'Hoạt động',
    'Báo cáo',
  ]);
  await expect(page.getByTestId('prep-student')).toHaveCount(0);
  const mode = (await page.getByTestId('sb-mode').boundingBox())!;
  const live = (await page.getByTestId('prep-live-mode').boundingBox())!;
  expect(Math.abs(mode.y - live.y)).toBeLessThan(2);
  await page.getByTestId('prep-live-mode').selectOption('live_course');
  await expect(page.getByTestId('sb-code-later')).toBeVisible();
  await page.getByRole('tab', { name: 'Bài giảng' }).click();
  await expect(page.getByTestId('item-row')).toHaveCount(0);
  await page.getByTestId('prep-add-curriculum').click();
  await expect(page.getByTestId('curriculum-box-search')).toBeVisible();
  // Hộp không có chân: nút thêm chỉ hiện ở đầu thẻ lesson đang chọn.
  await expect(page.getByTestId('curriculum-box').locator('footer')).toHaveCount(0);
  await expect(page.getByTestId('curriculum-box').locator('input[type="checkbox"]')).toHaveCount(0);
  await page.getByTestId('curriculum-box').getByRole('button', { name: 'Đóng' }).click();
  await page.getByTestId('prep-work-add').click();
  const box = page.getByTestId('work-box');
  await box.getByTestId('work-box-student').first().click();
  await box.getByRole('tab', { name: 'Tải lên' }).click();
  await box.getByTestId('work-file').setInputFiles({
    name: 'tranh.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await box.getByTestId('work-add').click();
  await expect(box.getByTestId('work-have')).toHaveCount(1);
});

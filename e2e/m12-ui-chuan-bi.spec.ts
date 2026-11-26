// 0.12.37 (sửa UI mốc 12 đợt 6): 3 thẻ buổi gần nhất và thẻ dang dở hiện ngay; màn chuẩn bị theo Phần 1 → Phần
// 2, "Bắt đầu buổi" ở trên; chế độ buổi là nút chia đoạn; hộp giáo trình có ô tìm và đếm; tải lên sản phẩm.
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

test('chuẩn bị buổi: thứ tự hai phần, nút Bắt đầu trong màn đầu, chế độ buổi, sản phẩm tải lên', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const list = (await sessionsOn(s, [2])) as any[];
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await expect(page.getByTestId('panel-start')).toBeInViewport();
  const part1 = (await page.getByTestId('prep-part1').boundingBox())!;
  const cur = (await page.getByTestId('prep-group-curriculum').boundingBox())!;
  expect(part1.y).toBeLessThan(cur.y);
  const modes = page.getByTestId('prep-live-mode');
  await expect(modes.locator('select')).toHaveCount(0);
  await modes.getByRole('button', { name: 'Live Course' }).click();
  await expect(modes.getByRole('button', { name: 'Live Course' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByTestId('prep-add-curriculum').click();
  await expect(page.getByTestId('curriculum-box-search')).toBeVisible();
  await expect(page.getByTestId('curriculum-box-count')).toHaveText('Đã chọn 0 mục');
  await expect(page.getByTestId('curriculum-box').locator('select')).toHaveCount(0);
  await page.getByTestId('curriculum-box').getByRole('button', { name: 'Đóng' }).click();
  await page.getByTestId('prep-work-add').first().click();
  const box = page.getByTestId('work-box');
  await box.getByRole('tab', { name: 'Tải lên' }).click();
  await box.getByTestId('work-file').setInputFiles({
    name: 'tranh.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await box.getByTestId('work-add').click();
  await expect(box.getByTestId('work-have')).toHaveCount(1);
});

// S1a, S1b (phiên 47): Hành trình lớp và thẻ buổi; mục của buổi qua bộ chọn chung (link, tài nguyên), ghi chú
// chuẩn bị; quyền: giáo viên không phải của lớp không thêm được mục.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

test('KB1a.1 Hành trình: tab đầu, buổi đã qua có kết quả, cuộn về tuần này', async ({ page }) => {
  const s = await freshSchool(['An', 'Bình']);
  const list = await sessionsOn(s, [-8, -1, 2]);
  const gv = await as(s.teacher.email);
  const base = `/schools/${s.sid}/classes/${s.classId}/sessions/${list[0].id}`;
  await gv.post(`${base}/late`);
  await gv.put(`${base}/records`, {
    attendance: s.students.map((x) => ({ studentId: x.id, state: 'present' })),
  });
  await gv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await expect(page.getByTestId('class-journey')).toBeVisible();
  // Số tuần tùy hôm nay là thứ mấy (−1 và +2 ngày có thể cùng tuần): 2 hoặc 3.
  await expect.poll(() => page.getByTestId('journey-week').count()).toBeGreaterThanOrEqual(2);
  const done = page.locator(`[data-testid="session-row"][data-id="${list[0].id}"]`);
  await expect(done.getByTestId('session-result')).toContainText('Có mặt 2/2');
  await page.getByTestId('journey-only-open').check();
  await expect(page.getByTestId('session-row')).toHaveCount(1);
});

test('KB1a.2 thẻ buổi chưa dạy: thêm link qua bộ chọn, Lesson Plan → thẻ hiện đủ', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const list = await sessionsOn(s, [2]);
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await page.getByRole('tab', { name: 'Bài giảng' }).click();
  await page.getByTestId('items-add').click();
  // Link dán vào được lưu ở "Của tôi" rồi mới thêm vào buổi.
  await page.getByTestId('pick-src-mine').click();
  await page.getByTestId('pick-link').click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByLabel('Link (https://…)').fill('https://www.youtube.com/watch?v=abc');
  await dialog.getByRole('button', { name: 'Lưu và chọn' }).click();
  await expect(page.getByTestId('pick-chosen')).toContainText('youtube');
  await page.getByTestId('pick-done').click();
  await expect(page.getByTestId('item-row')).toHaveCount(1);
  await page.getByRole('tab', { name: 'Thông tin' }).click();
  await page.getByTestId('plan-box').fill('In 10 phiếu');
  await page.getByTestId('plan-box').blur();
  await expect(page.getByText('Đã lưu Lesson Plan.')).toBeVisible();
  await page.getByRole('button', { name: 'Đóng' }).first().click();
  const card = page.locator(`[data-testid="session-row"][data-id="${list[0].id}"]`);
  await expect(card.getByTestId('session-items')).toContainText('youtube');
  await expect(card).toContainText('In 10 phiếu');
});

test('quyền: giáo viên không phải của lớp không thêm được mục vào buổi', async () => {
  const a = await freshSchool();
  const list = await sessionsOn(a, [2]);
  const b = await freshSchool();
  const other = await as(b.teacher.email);
  expect(
    await other.status(
      'POST',
      `/schools/${a.sid}/classes/${a.classId}/sessions/${list[0].id}/items`,
      {
        kind: 'link',
        ref: 'https://x.y',
      },
    ),
  ).not.toBe(200);
  await other.dispose();
});

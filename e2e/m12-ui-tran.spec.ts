// 0.12.34 (sửa UI mốc 12 đợt 3): không nút / ô nào tràn khỏi thẻ và hàng; bảng lịch đọc đủ chữ; trang lớp mở
// ở đầu trang.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';
import { approvedLesson, expectNoOverflow, expectSelectsReadable, unitOf } from './m12UiKit';

test.use({ viewport: { width: 1280, height: 820 } });

for (const who of ['hocvu@thu.local', 'giaovien'] as const)
  test(`Thư viện không tràn (${who})`, async ({ page }) => {
    const s = await freshSchool();
    await loginPage(page, who === 'giaovien' ? s.teacher.email : who);
    await page.goto('/#/kho');
    const first = page.getByTestId('kho-item').first();
    await first.or(page.getByText(/Chưa có mục nào/)).waitFor();
    test.skip(!(await first.count()), 'thư viện trống');
    await expectNoOverflow(page, '[data-testid="kho-item"]');
  });

test('Trang lớp mở ở đầu trang; bảng lịch đọc đủ chữ, không tràn', async ({ page }) => {
  const s = await freshSchool(['An']);
  await sessionsOn(s, [-14, -7, 0, 7, 14]);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await expect(page.getByTestId('journey-week').first()).toBeAttached();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.getByRole('tab', { name: 'Cài đặt lớp' }).click();
  await page.getByTestId('schedule-summary').first().click();
  await expectSelectsReadable(page, '[data-testid="class-schedule"]');
  await expectNoOverflow(page, '[data-testid="class-schedule"]');
});

test('Giáo trình: hàng bài và set không tràn khỏi Unit', async ({ page }) => {
  const s = await freshSchool();
  const ref = await approvedLesson(s.teacher.email, 'Bài có tên rất dài để kiểm hàng của set');
  const hv = await as('hocvu@thu.local');
  const cu = await hv.post('/curricula', { name: `UI tràn ${Date.now()}` });
  const lesson = { name: 'Lesson có tên rất dài để kiểm tự cắt dòng', items: [ref] };
  await hv.put(`/curricula/${cu.id}`, { name: cu.name, units: [unitOf('u1', [lesson])] });
  await loginPage(page, 'hocvu@thu.local');
  await page.goto(`/#/giao-trinh?gt=${cu.id}&muc=u.u1`);
  await expect(page.getByTestId('gt-lesson')).toHaveCount(1);
  await expectNoOverflow(page, '[data-testid="gt"]');
  await page.getByTestId('gt-lesson-open').click();
  await expect(page.getByTestId('gt-lesson-detail')).toBeVisible();
  await expectNoOverflow(page, '[data-testid="gt"]');
  await hv.del(`/curricula/${cu.id}`);
  await hv.dispose();
});

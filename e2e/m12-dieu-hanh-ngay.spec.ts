// S2a, S2b (phiên 47): Điều hành: khối Hôm nay, nhắc giáo viên chốt (hiện ở Hôm nay của giáo viên), trang giáo
// viên, xếp dạy thay theo khoảng ngày (người dạy thay thấy buổi), lịch tuần lọc theo giáo viên, chuyển nhiều em.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn, vnDate } from './m12Ux';

test('KB2a.1 buổi quá giờ → Nhắc giáo viên chốt → giáo viên thấy lời nhắc ở Hôm nay', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  await sessionsOn(s, [-1]);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}`);
  await page.getByTestId('ops-overdue').getByTestId('remind-close').first().click();
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await expect(page.getByTestId('backlog-notice')).toContainText('Điều hành nhắc');
});

test('KB2a.2 trang giáo viên → Xếp dạy thay theo khoảng ngày → người dạy thay thấy buổi', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  await sessionsOn(s, [1, 2, 3]);
  // Giáo viên thứ hai của trường (dạy thay).
  const qt = await as(s.admin.email);
  const tag = Math.random().toString(36).slice(2, 8);
  const inv = await qt.post(`/schools/${s.sid}/invites`, {
    name: `Cô Hoa ${tag}`,
    email: `hoa-${tag}@e2e.local`,
    role: 'teacher',
  });
  await qt.dispose();
  await page.request.post(`/api/v1/invites/${inv.invites[0].token}/accept`, {
    data: { password: 'matkhau123' },
  });
  await page.context().clearCookies();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/giao-vien/${s.teacher.id}`);
  await page.getByTestId('tp-sub').click();
  await page
    .locator('input[type="date"]')
    .nth(1)
    .fill(vnDate(Date.now() + 4 * 86_400_000));
  await page.getByTestId('sub-look').click();
  await expect(page.getByTestId('sub-sessions').locator('tr')).toHaveCount(3);
  await page.getByLabel('Một người cho tất cả').selectOption({ label: `Cô Hoa ${tag}` });
  await page.getByTestId('sub-save').click();
  await page.context().clearCookies();
  await loginPage(page, `hoa-${tag}@e2e.local`);
  await page.goto('/#/hom-nay');
  await expect(page.getByTestId('week-item').first()).toBeVisible();
});

test('KB2b.1 lịch tuần lọc theo giáo viên', async ({ page }) => {
  const s = await freshSchool();
  await sessionsOn(s, [0]);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lich`);
  await page.getByTestId('week-teacher').selectOption(s.teacher.id);
  await expect(page.getByTestId('week-item')).toHaveCount(1);
});

test('KB2b.2 chọn 2 em → Chuyển sang lớp 4B → hồ sơ đi theo', async ({ page }) => {
  const s = await freshSchool(['An', 'Bình', 'Chi']);
  const qt = await as(s.admin.email);
  await qt.post(`/schools/${s.sid}/classes`, { name: '4B' });
  await qt.dispose();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  const rows = page.getByTestId('school-student-row');
  await rows.nth(0).getByRole('checkbox').check();
  await rows.nth(1).getByRole('checkbox').check();
  await page.getByLabel('Lớp để thêm vào').selectOption({ label: '4B' });
  await page.getByTestId('bulk-move').click();
  await page.getByRole('button', { name: 'Chuyển lớp' }).click();
  await expect(page.getByText(/Đã chuyển 2 em/)).toBeVisible();
});

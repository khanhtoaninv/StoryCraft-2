// S2a, S2b (phiên 47): Vận hành: khối Hôm nay, nhắc giáo viên chốt (hiện ở Hôm nay của giáo viên), trang giáo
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
  await expect(page.getByTestId('backlog-session')).toContainText('Chưa điểm danh');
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
  // Kiểm qua máy chủ (14 ngày): lịch tuần hiện tại có thể không có buổi nào khi ca chạy vào Chủ nhật.
  const wk = await page.request.get(`/api/v1/me/week?from=${vnDate(Date.now())}&days=14`);
  const list = (await wk.json()).sessions as { role: string }[];
  expect(list.some((x) => x.role === 'substitute')).toBe(true);
});

test('KB2b.1 lịch tuần lọc theo giáo viên', async ({ page }) => {
  const s = await freshSchool();
  await sessionsOn(s, [0]);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lich`);
  await page.getByTestId('week-teacher').selectOption(s.teacher.id);
  await expect(page.getByTestId('week-item')).toHaveCount(1);
});

test('KB2b.2 (bản 3.2 đợt 4) Chuyển lớp qua bảng phụ hai bảng → hồ sơ đi theo, em mới hiện bên phải', async ({
  page,
}) => {
  const s = await freshSchool(['An', 'Bình', 'Chi']);
  const qt = await as(s.admin.email);
  const b4 = await qt.post(`/schools/${s.sid}/classes`, { name: '4B' });
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  const row = page.getByTestId('school-student-row').filter({ hasText: 'An' }).first();
  await row.getByTestId('more').click();
  await row.getByTestId('row-move').click();
  const panel = page.getByTestId('enroll-panel');
  await panel.getByTestId('enroll-target').selectOption({ label: '4B' });
  await expect(panel.getByTestId('enroll-left')).toContainText('Chuyển đi');
  await expect(panel.getByTestId('enroll-new')).toContainText('+ Mới từ');
  await panel.getByTestId('enroll-save').click();
  await expect(page.getByText(/chuyển sang 4B/)).toBeVisible();
  const all = (await qt.get(`/schools/${s.sid}/students`)) as any[];
  expect(all.find((x) => x.name === 'An').classes).toEqual([b4.id]);
  await qt.dispose();
});

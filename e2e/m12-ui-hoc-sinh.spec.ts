// 0.12.33 (sửa UI mốc 12 đợt 2): Gán lớp không cho chọn lớp em đang học và tick thêm được; Bảo lưu / Ngừng học
// chọn lớp bằng nút, ngày bằng ô chọn ngày; Ngừng học hỏi xác nhận; ngăn chi tiết đủ khối.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

test('Gán lớp: bỏ lớp đang học khỏi lớp đích, tick thêm em thì bên phải có "+ Mới"', async ({
  page,
}) => {
  const s = await freshSchool(['An', 'Bình', 'Chi']);
  const qt = await as(s.admin.email);
  const b = (await qt.post(`/schools/${s.sid}/classes`, { name: '4B' })) as any;
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  const row = page.getByTestId('school-student-row').filter({ hasText: 'An' }).first();
  await row.getByTestId('row-enroll').click();
  const panel = page.getByTestId('enroll-panel');
  await expect(panel.getByTestId('enroll-target').locator('option')).toHaveText(['4B']);
  await expect(panel.getByTestId('enroll-new')).toHaveCount(1);
  await panel.getByTestId('enroll-pick').filter({ hasText: 'Bình' }).locator('input').check();
  await expect(panel.getByTestId('enroll-new')).toHaveCount(2);
  await expect(panel.getByTestId('enroll-save')).toHaveText('Gán lớp (2 em)');
  await panel.getByTestId('enroll-save').click();
  await expect(page.getByText(/Đã gán 2 em vào 4B/)).toBeVisible();
  const all = (await qt.get(`/schools/${s.sid}/students`)) as any[];
  expect(all.filter((x) => x.classes.includes(b.id))).toHaveLength(2);
  await qt.dispose();
});

test('Bảo lưu và Ngừng học: chọn lớp bằng nút, ngày bằng ô ngày, ngừng học có bước xác nhận', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  const qt = await as(s.admin.email);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  const row = page.getByTestId('school-student-row').first();
  await row.getByTestId('more').click();
  await row.getByTestId('row-pause').click();
  const panel = page.getByTestId('status-panel');
  await expect(panel.getByTestId('status-class')).toHaveCount(1);
  await expect(panel.getByTestId('status-date')).toHaveAttribute('type', 'date');
  await expect(panel.getByTestId('status-back')).toHaveAttribute('type', 'date');
  await expect(panel.getByText(/số thứ tự/)).toHaveCount(0);
  await panel.getByTestId('status-reason').fill('Về quê');
  await panel.getByTestId('status-save').click();
  await expect(row.getByTestId('class-chip')).toContainText('bảo lưu');
  await row.getByTestId('more').click();
  await row.getByTestId('row-stop').click();
  await page.getByTestId('status-panel').getByTestId('status-save').click();
  await expect(page.getByText(/Hồ sơ và lịch sử không bị xóa/)).toBeVisible();
  await page.getByRole('button', { name: 'Xác nhận ngừng học' }).click();
  await expect(page.getByTestId('status-panel')).toHaveCount(0);
  const all = (await qt.get(`/schools/${s.sid}/students`)) as any[];
  expect(all[0].classes).toEqual([]);
  await qt.dispose();
});

test('Ngăn chi tiết đủ khối; "Nhập từ file" ở thanh bảng', async ({ page }) => {
  const s = await freshSchool(['An']);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  await expect(page.getByTestId('students-import')).toBeVisible();
  await page.getByTestId('school-student').first().click();
  const drawer = page.getByTestId('student-drawer');
  for (const id of [
    'drawer-head',
    'drawer-classes',
    'drawer-pending',
    'drawer-history',
    'drawer-notes',
  ])
    await expect(drawer.getByTestId(id)).toBeAttached();
  await expect(drawer.getByRole('button', { name: 'Nhập từ file' })).toHaveCount(0);
});

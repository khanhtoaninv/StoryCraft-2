// S4 (phiên 47): Admin chi tiết: tạo trường kèm mời Điều hành; tìm tài khoản giáo viên, đặt lại mật khẩu bằng
// liên kết; nhật ký hệ thống ghi lại; Admin không đọc được hồ sơ học sinh (K4).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

test('KB4.1 tạo trường kèm email Điều hành → lời mời chờ', async ({ page }) => {
  await freshSchool();
  const tag = Math.random().toString(36).slice(2, 8);
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/truong');
  await page.getByTestId('new-school-name').fill(`Trường Admin ${tag}`);
  await page.getByLabel(/Họ tên người Điều hành/).fill('Cô Điều');
  await page.getByTestId('new-school-ops').fill(`dh-${tag}@e2e.local`);
  await page.getByRole('button', { name: 'Tạo trường' }).click();
  await expect(page.getByRole('alertdialog').getByLabel('Liên kết')).toHaveValue(/#\/moi\//, {
    timeout: 20_000,
  });
  await page.getByRole('button', { name: 'Đóng' }).click();
  await expect(page.getByTestId('sys-school').filter({ hasText: tag })).toContainText(
    '1 lời mời chờ',
    { timeout: 20_000 },
  );
});

test('KB4.2 tìm giáo viên → đặt lại mật khẩu → liên kết dùng được; nhật ký ghi lại', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/tai-khoan');
  const row = page.getByTestId('sys-user').filter({ hasText: s.teacher.email });
  // Tìm lại nếu lượt đầu chưa ra (tài khoản vừa tạo, máy chủ đang bận).
  await expect(async () => {
    await page.getByTestId('sys-user-q').fill(s.teacher.email);
    const res = page.waitForResponse((r) => r.url().includes('/sys/users?q='), { timeout: 5000 });
    await page.getByRole('button', { name: 'Tìm' }).click();
    expect((await res).status()).toBe(200);
    await expect(row).toContainText(s.schoolName, { timeout: 3000 });
  }).toPass({ timeout: 25_000 });
  await row.getByTestId('sys-user-reset').click();
  await page.getByRole('button', { name: 'Tạo liên kết' }).click();
  const box = page.getByRole('alertdialog').getByLabel('Liên kết');
  await expect(box).toHaveValue(/#\/dat-lai\//, { timeout: 20_000 });
  const link = await box.inputValue();
  await page.getByRole('button', { name: 'Đóng' }).click();
  await page.goto('/#/he-thong/nhat-ky');
  await expect(page.locator('[data-action="user.reset"]').first()).toBeVisible();
  await page.context().clearCookies();
  await page.goto(link.replace(/^https?:\/\/[^/]+/, ''));
  await page.getByLabel('Mật khẩu mới').fill('matkhau456');
  await page.getByRole('button', { name: 'Đặt mật khẩu' }).click();
  await expect(page.getByText('Đã đặt mật khẩu mới')).toBeVisible();
  const r = await page.request.post('/api/v1/auth/login', {
    data: { email: s.teacher.email, password: 'matkhau456' },
  });
  expect(r.ok()).toBe(true);
});

test('K4: Admin không đọc được hồ sơ học sinh của trường', async () => {
  const s = await freshSchool(['An']);
  const ad = await as('admin@thu.local');
  expect(await ad.status('GET', `/schools/${s.sid}/students/${s.students[0].id}`)).toBe(404);
  await ad.dispose();
});

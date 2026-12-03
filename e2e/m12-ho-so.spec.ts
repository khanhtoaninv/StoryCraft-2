// 0.12.171: hồ sơ tài khoản cho mọi vai; Admin vào trang Tài khoản là thấy cả danh sách, bấm một dòng mở hồ sơ;
// menu Admin có Giáo trình đứng trên Thư viện.
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

test('HS1 Admin: Giáo trình đứng trên Thư viện; Tài khoản hiện sẵn danh sách; bấm dòng mở hồ sơ và sửa', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/tai-khoan');
  const cur = await page.getByTestId('nav-curricula').boundingBox();
  const lib = await page.getByTestId('nav-library').boundingBox();
  expect(cur!.y).toBeLessThan(lib!.y);
  // Chưa gõ gì đã có danh sách.
  const row = page.getByTestId('sys-user').filter({ hasText: s.teacher.email });
  await expect(page.getByTestId('sys-user').first()).toBeVisible({ timeout: 20_000 });
  await page.getByTestId('sys-user-q').fill(s.teacher.email);
  await page.getByRole('button', { name: 'Tìm' }).click();
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.click();
  await expect(page.getByTestId('profile')).toBeVisible();
  await page.getByTestId('profile-f-display').fill('Cô Hồ Sơ');
  await page.getByTestId('profile-f-bio').fill('Giới thiệu thử');
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click();
  await expect(page.getByTestId('profile-name')).toHaveText('Cô Hồ Sơ');
  await expect(page.getByTestId('profile-readonly')).toContainText(s.teacher.email);
});

test('HS2 Giáo viên tự sửa hồ sơ của mình qua "Hồ sơ của tôi"', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/tai-khoan');
  await expect(page.getByTestId('profile')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('account-hub')).toContainText(s.schoolName);
  await page.getByTestId('profile-f-phone').fill('0901 234 567');
  await page.getByRole('button', { name: 'Lưu hồ sơ' }).click();
  await page.reload();
  await expect(page.getByTestId('profile-f-phone')).toHaveValue('0901 234 567', {
    timeout: 20_000,
  });
});

// Mốc 13a, 0.13.7 (bản phác `docs/ban-phac/admin-tai-khoan/tai-khoan.html`): Admin › Tài khoản: tìm khi gõ, chip
// trạng thái, hộp chi tiết (trường và vai, Vận hành duy nhất không gỡ được), khóa / mở khóa, mời người dùng.
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

test.use({ viewport: { width: 1440, height: 900 } });

test('Tài khoản: tìm, mở chi tiết, Vận hành duy nhất, khóa và mở khóa, mời người dùng', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/tai-khoan');
  await expect(page.getByTestId('sys-user').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByTestId('sys-user-sum')).toContainText('tài khoản');

  // Tìm khi gõ (không có nút Tìm); bấm dòng mở hộp chi tiết, hộp ghi trường và vai.
  await page.getByTestId('sys-user-q').fill(s.admin.email);
  const row = page.getByTestId('sys-user').filter({ hasText: s.admin.email });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.click();
  const detail = page.getByTestId('sys-user-detail');
  await expect(detail).toBeVisible();
  const school = detail.getByTestId('sys-user-school').filter({ hasText: s.schoolName });
  await expect(school).toContainText('Vận hành duy nhất');
  await expect(school.getByTestId('sys-user-remove-ops')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);

  // Khóa giáo viên (không có hậu quả: xác nhận một bước); chip "Đang khóa" thấy, "Đang dùng" không còn.
  await page.getByTestId('sys-user-q').fill(s.teacher.email);
  const trow = page.getByTestId('sys-user').filter({ hasText: s.teacher.email });
  await expect(trow).toBeVisible({ timeout: 20_000 });
  await trow.click();
  await page.getByTestId('sys-user-lock').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Khóa tài khoản' }).click();
  await expect(page.getByTestId('sys-user-locked')).toBeVisible({ timeout: 20_000 });
  await page.keyboard.press('Escape');
  await expect(trow).toHaveCount(0, { timeout: 20_000 });
  await page.getByRole('button', { name: /^Đang khóa/ }).click();
  await expect(trow).toBeVisible({ timeout: 20_000 });
  await trow.click();
  await page.getByTestId('sys-user-unlock').click();
  await expect(page.getByTestId('sys-user-locked')).toHaveCount(0, { timeout: 20_000 });
  await page.keyboard.press('Escape');

  // Mời người dùng: nút Tạo liên kết chỉ bật khi đủ email, tên và một vai.
  await page.getByTestId('sys-invite').click();
  const submit = page.getByTestId('sys-invite-submit');
  await expect(submit).toBeDisabled();
  await page.getByTestId('sys-invite-email').fill(`hv-${s.teacher.id.slice(0, 6)}@e2e.local`);
  await page.getByTestId('sys-invite-name').fill('Cô Học Vụ Mới');
  await expect(submit).toBeDisabled();
  await page.getByTestId('sys-invite-academic').check();
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole('alertdialog').getByLabel('Liên kết')).toHaveValue(/#\/moi\//, {
    timeout: 20_000,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đóng' }).click();
  await expect(page.getByTestId('sys-invite-dialog')).toHaveCount(0);
});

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
    timeout: 60_000,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đóng' }).click();
  await expect(page.getByTestId('sys-invite-dialog')).toHaveCount(0);
});

test('Tạo tài khoản: mật khẩu tạm hiện một lần; đăng nhập lần đầu phải đặt mật khẩu mới', async ({
  page,
}) => {
  await freshSchool();
  const tag = Math.random().toString(36).slice(2, 8);
  const email = `tt-${tag}@e2e.local`;
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/tai-khoan');
  await page.getByTestId('sys-create').click();
  const submit = page.getByTestId('sys-create-submit');
  await expect(submit).toBeDisabled();
  await page.getByTestId('sys-create-name').fill('Cô Mật Khẩu Tạm');
  await page.getByTestId('sys-create-email').fill(email);
  await page.getByTestId('sys-create-academic').check();
  await expect(submit).toBeEnabled();
  await submit.click();
  const box = page.getByRole('alertdialog').getByLabel('Mật khẩu tạm');
  await expect(box).toHaveValue(/^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/, {
    timeout: 60_000,
  });
  const temp = await box.inputValue();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đóng' }).click();

  // Danh sách: dòng mới có huy hiệu "Chờ đổi mật khẩu".
  await page.getByTestId('sys-user-q').fill(email);
  const row = page.getByTestId('sys-user').filter({ hasText: email });
  await expect(row).toContainText('Chờ đổi mật khẩu', { timeout: 20_000 });

  // Đăng nhập bằng mật khẩu tạm: chỉ thấy màn đặt mật khẩu mới.
  await page.context().clearCookies();
  const res = await page.request.post('/api/v1/auth/login', { data: { email, password: temp } });
  expect(res.ok()).toBe(true);
  await page.goto('/#/he-thong');
  await page.reload();
  await expect(page.getByTestId('force-password')).toBeVisible({ timeout: 20_000 });
  const save = page.getByTestId('force-submit');
  await page.getByTestId('force-new').fill('ngan');
  await expect(save).toBeDisabled();
  await page.getByTestId('force-new').fill('matkhau-rieng-9');
  await page.getByTestId('force-again').fill('matkhau-rieng-9');
  await save.click();
  await expect(page.getByTestId('force-password')).toHaveCount(0, { timeout: 20_000 });
});

test('Tạo tài khoản kèm username, mật khẩu Admin đặt, thông tin; đăng nhập bằng username', async ({
  page,
}) => {
  await freshSchool();
  const tag = Math.random().toString(36).slice(2, 8);
  const username = `gv.${tag}`;
  const email = `un-${tag}@e2e.local`;
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong/tai-khoan');
  await page.getByTestId('sys-create').click();
  const submit = page.getByTestId('sys-create-submit');
  // Lỗi hiện ngay dưới ô, nút tạo mờ.
  await page.getByTestId('sys-create-name').fill('Cô Username');
  await page.getByTestId('sys-create-email').fill(email);
  await page.getByTestId('sys-create-academic').check();
  await page.getByTestId('sys-create-username').fill('Ab');
  await expect(submit).toBeDisabled();
  await page.getByTestId('sys-create-username').fill(username);
  await page.getByTestId('sys-create-password').fill('ngan');
  await expect(submit).toBeDisabled();
  await page.getByTestId('sys-create-gen').click();
  const given = await page.getByTestId('sys-create-password').inputValue();
  expect(given).toHaveLength(12);
  await page.getByTestId('sys-create-display').fill('Cô Hương');
  await page.getByTestId('sys-create-phone').fill('0901 234 567');
  await page.getByTestId('sys-create-bio').fill('Dạy Starters');
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByRole('alertdialog').getByLabel('Mật khẩu tạm')).toHaveValue(given, {
    timeout: 60_000,
  });
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đóng' }).click();

  // Danh sách tìm được theo username; hộp chi tiết hiện username.
  await page.getByTestId('sys-user-q').fill(username);
  const row = page.getByTestId('sys-user').filter({ hasText: email });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await row.click();
  await expect(page.getByTestId('sys-user-username')).toHaveText(username);

  // Đăng nhập bằng username qua màn đăng nhập.
  await page.context().clearCookies();
  await page.goto('/#/dang-nhap');
  await page.reload();
  await page.getByLabel('Email hoặc username').fill(username.toUpperCase());
  await page.getByLabel('Mật khẩu').fill(given);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page.getByTestId('force-password')).toBeVisible({ timeout: 20_000 });
});

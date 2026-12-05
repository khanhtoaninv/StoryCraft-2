// Mốc 13a (0.13.15): Admin làm tất. Màn Giáo viên, Học sinh, Lớp của mọi trường (chọn nhiều, xóa vào Thùng rác có hỏi) và Thùng rác
// (khôi phục, xóa hẳn có hỏi riêng).
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

test.use({ viewport: { width: 1440, height: 900 } });

test('Admin: học sinh, giáo viên, lớp vào Thùng rác, khôi phục, xóa hẳn', async ({ page }) => {
  const tag = Math.random().toString(36).slice(2, 6);
  const s = await freshSchool([`Bảo An ${tag}`, `Gia Hân ${tag}`]);
  await loginPage(page, 'admin@thu.local');

  // Học sinh: lọc theo trường, chọn hai em, chuyển vào Thùng rác (có hỏi).
  await page.goto('/#/he-thong/hoc-sinh');
  // 0.13.19: mặc định xem một trường, không đọc "Tất cả" (nhiều trường thì chậm).
  await expect(page.getByTestId('roster-school')).not.toHaveValue('*');
  await page.getByTestId('roster-school').selectOption(s.sid);
  await expect(page.getByTestId('roster-student')).toHaveCount(2, { timeout: 30_000 });
  await page.getByRole('checkbox', { name: `Chọn Bảo An ${tag}` }).check();
  await page.getByRole('checkbox', { name: `Chọn Gia Hân ${tag}` }).check();
  await expect(page.getByTestId('roster-bulk')).toContainText('2 học sinh đã chọn');
  await page.getByTestId('roster-trash').click();
  const dlg = page.getByRole('alertdialog');
  await expect(dlg).toContainText('Chuyển 2 học sinh vào Thùng rác?');
  await dlg.getByRole('button', { name: 'Chuyển vào Thùng rác' }).click();
  await expect(page.getByTestId('roster-student')).toHaveCount(0, { timeout: 30_000 });

  // Giáo viên: ngừng dạy rồi xóa vào Thùng rác.
  await page.goto('/#/he-thong/giao-vien');
  await page.getByTestId('roster-school').selectOption(s.sid);
  await expect(page.getByTestId('roster-teacher')).toHaveCount(1, { timeout: 30_000 });
  await page.getByRole('checkbox', { name: /^Chọn Giáo viên/ }).check();
  await page.getByTestId('roster-trash').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Chuyển vào Thùng rác' }).click();
  await expect(page.getByTestId('roster-teacher')).toHaveCount(0, { timeout: 30_000 });

  // Lớp: xóa lớp 3A vào Thùng rác.
  await page.goto('/#/he-thong/lop');
  await page.getByTestId('roster-school').selectOption(s.sid);
  await expect(page.getByTestId('roster-class')).toHaveCount(1, { timeout: 30_000 });
  await page.getByRole('checkbox', { name: 'Chọn 3A' }).check();
  await page.getByTestId('roster-trash').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Chuyển vào Thùng rác' }).click();
  await expect(page.getByTestId('roster-class')).toHaveCount(0, { timeout: 30_000 });

  // Thùng rác: đủ bốn mục của trường này; khôi phục lớp; xóa hẳn một học sinh (hỏi riêng).
  await page.goto('/#/he-thong/thung-rac');
  const rows = page.getByTestId('roster-trash-row').filter({ hasText: s.schoolName });
  await expect(rows).toHaveCount(4, { timeout: 30_000 });
  await rows.filter({ hasText: '3A' }).getByTestId('roster-restore').click();
  await expect(rows).toHaveCount(3, { timeout: 30_000 });
  await rows
    .filter({ hasText: `Bảo An ${tag}` })
    .getByTestId('roster-purge')
    .click();
  await expect(page.getByRole('alertdialog')).toContainText('không khôi phục được nữa');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa hẳn' }).click();
  await expect(rows).toHaveCount(2, { timeout: 30_000 });

  // Lớp đã khôi phục hiện lại ở màn Lớp.
  await page.goto('/#/he-thong/lop');
  await page.getByTestId('roster-school').selectOption(s.sid);
  await expect(page.getByTestId('roster-class')).toHaveCount(1, { timeout: 30_000 });
});

test('Admin mở trang trường như Vận hành; tạo giáo viên ở form Tạo giáo viên', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto(`/#/truong/${s.sid}/hoc-sinh`);
  await expect(page.getByRole('heading', { name: /Học sinh/ }).first()).toBeVisible({
    timeout: 30_000,
  });
  await expect(page.getByText('Bạn không có quyền')).toHaveCount(0);

  const tag = Math.random().toString(36).slice(2, 7);
  await page.goto('/#/he-thong/giao-vien');
  await page.getByTestId('roster-create').click();
  await page.getByTestId('sys-create-name').fill(`Cô Mới ${tag}`);
  await page.getByTestId('sys-create-email').fill(`moi-${tag}@e2e.local`);
  await page
    .locator('[data-testid="sys-create-teach"]')
    .filter({ has: page.locator('xpath=.') })
    .first()
    .check();
  await page.getByTestId('sys-create-submit').click();
  await expect(page.getByRole('alertdialog').getByLabel('Mật khẩu tạm')).toBeVisible({
    timeout: 60_000,
  });
});

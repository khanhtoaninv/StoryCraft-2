// S0 (phiên 47): chặn lỗi, gọn luồng. KB0.2 địa chỉ gốc → trang đầu theo vai; KB0.3 thẻ lớp tóm tắt, ghi sổ
// bù; KB0.4 nhật ký bằng lời; KB0.5 Admin: menu có Chờ duyệt, hỏi lại khi gỡ vai Học vụ. KB0.1 (Thư viện chỉ
// Xem / Nhân bản với bài người khác) ở m12-thu-vien-the.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

test('KB0.2 địa chỉ gốc đưa giáo viên về Hôm nay, Vận hành về trường; #/soan là course trên máy', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto('/');
  await expect(page).toHaveURL(/#\/hom-nay$/);
  await page.goto('/#/soan');
  await expect(page.getByTestId('account-page')).toHaveCount(0);
  await page.context().clearCookies();
  await loginPage(page, s.admin.email);
  await page.goto('/');
  await expect(page).toHaveURL(new RegExp(`#/truong/${s.sid}$`));
});

test('KB0.3 thẻ lớp tóm tắt dẫn vào Trang lớp; buổi đã qua chưa chốt: ghi sổ tự do (không hỏi ghi bù) rồi Chốt buổi → Xong', async ({
  page,
}) => {
  const s = await freshSchool(['An', 'Bình']);
  await sessionsOn(s, [-1, 3]);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/lop');
  const card = page.getByTestId('my-class');
  await expect(card).toContainText('Buổi 0/2');
  await expect(card.getByTestId('class-school')).toBeVisible();
  await expect(card.getByTestId('class-teacher')).toBeVisible();
  await expect(card.getByTestId('class-stale')).toContainText('1 buổi');
  await card.click();
  await expect(page.getByTestId('class-journey')).toBeVisible();
  await page.locator('[data-testid="session-row"][data-overdue="1"]').click();
  await page.getByRole('tab', { name: 'Hoạt động' }).click(); // 0.13.9: nhập sổ tự do, không hỏi ghi bù
  await expect(page.getByTestId('after-students')).toBeVisible();
  await expect(page.getByTestId('after-close')).toBeDisabled(); // chưa điểm danh, chưa có báo cáo
  await page.getByRole('button', { name: /Đánh dấu 2 em còn lại là có mặt/ }).click();
  await page.getByTestId('after-summary').fill('Cả lớp tập trung.');
  await page.getByTestId('after-summary').blur();
  await expect(page.getByTestId('after-close')).toBeEnabled();
  await page.getByTestId('after-close').click();
  await expect(page.getByTestId('after-bar')).toContainText('Xong');
  await expect(page.getByTestId('after-reopen')).toBeVisible();
});

test('KB0.4 nhật ký truy cập viết bằng lời, gộp lượt trùng, lọc theo tên em', async ({ page }) => {
  const s = await freshSchool(['Nguyễn An', 'Trần Bình']);
  const qt = await as(s.admin.email);
  for (let i = 0; i < 3; i++) await qt.get(`/schools/${s.sid}/students/${s.students[0].id}`);
  await qt.get(`/schools/${s.sid}/students/${s.students[1].id}`);
  await qt.dispose();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/nhat-ky`);
  await page.getByTestId('log-search').fill('nguyen');
  const line = page.getByTestId('log-line').filter({ hasText: 'Nguyễn An' }).first();
  await expect(line).toContainText('xem hồ sơ em Nguyễn An');
  await expect(line).toContainText('lượt');
  await expect(page.getByTestId('log-line').filter({ hasText: 'Trần Bình' })).toHaveCount(0);
});

test('KB0.5 Admin: menu có Chờ duyệt, Trường; gỡ vai Học vụ hỏi lại', async ({ page }) => {
  await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong');
  await expect(page.getByTestId('nav-review')).toBeVisible();
  await expect(page.getByTestId('nav-sys-schools')).toBeVisible();
  const row = page.getByTestId('sys-person').filter({ hasText: 'Học vụ' }).first();
  if (await row.count()) {
    await row.click();
    await page
      .getByTestId('sys-person-drawer')
      .getByRole('checkbox', { name: /^Học vụ/ })
      .click();
    await expect(page.getByRole('alertdialog')).toContainText('Gỡ vai Học vụ');
    await page.getByRole('button', { name: 'Thôi' }).click();
  }
  await expect(page.getByTestId('sys-tools')).toBeVisible();
});

test('quyền: giáo viên không sửa được bài đã duyệt của người khác', async () => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const lib = (await gv.get('/lib/library')) as any[];
  const other = lib.find((x) => x.kind === 'course' && x.ownerId !== s.teacher.id);
  if (other)
    expect(await gv.status('POST', `/lib/courses/${other.id}/new-rev`, { id: 'c_x_e2e' })).toBe(
      403,
    );
  await gv.dispose();
});

// 0.12.39 (sửa UI mốc 12 đợt 8): Admin bấm hàng mở ngăn; Duyệt bài thấy xem trước ngay, đề nghị sửa thiếu ghi
// chú thì không xác nhận được; Cài đặt lớp đủ lịch, học sinh, buổi; ngăn giáo viên gán / gỡ chủ nhiệm; Hôm nay
// có lời chào và lối vào nhanh; học sinh nhập mã thì thấy lưới tên cùng màn.
import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn, startTodayLive } from './m12Ux';

test.use({ viewport: { width: 1280, height: 820 } });
const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

test('Admin: bảng có vai, trạng thái, đăng nhập cuối; bấm hàng mở ngăn tick vai', async ({
  page,
}) => {
  await freshSchool();
  await loginPage(page, 'admin@thu.local');
  await page.goto('/#/he-thong');
  const table = page.getByTestId('sys-people');
  await expect(table).toContainText('Đăng nhập cuối');
  await expect(table.getByRole('switch')).toHaveCount(0);
  await page.getByTestId('sys-person').first().click();
  await expect(page.getByTestId('sys-person-drawer').getByRole('checkbox').first()).toBeVisible();
});

test('Duyệt bài: xem trước tự hiện; đề nghị sửa phải có ghi chú', async ({ page }) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const id = `c_ui_q_${Math.random().toString(36).slice(2, 8)}`;
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title: `Chờ ${id}`, status: 'draft', doneAt: null },
  });
  await gv.post(`/lib/items/${id}/submit`, { client: 'e2e' });
  await gv.dispose();
  await loginPage(page, 'hocvu@thu.local');
  await page.goto('/#/cho-duyet');
  await page.getByTestId('queue-item').filter({ hasText: id }).click();
  await expect(page.getByTestId('queue-preview').locator('iframe')).toBeVisible();
  await expect(page.getByTestId('review-confirm')).toBeDisabled();
  await page.getByTestId('review-fix').check();
  await expect(page.getByTestId('review-confirm')).toBeDisabled();
  await page.getByTestId('review-note').fill('Thêm phụ đề');
  await page.getByTestId('review-confirm').click();
  await page.getByRole('tab', { name: /Đã đề nghị sửa/ }).click();
  await expect(page.getByTestId('review-history')).toContainText(`Chờ ${id}`);
});

test('Cài đặt lớp: lịch dạng hàng tóm tắt, học sinh và buổi sắp tới cùng màn', async ({ page }) => {
  const s = await freshSchool(['An']);
  await sessionsOn(s, [2, 9]);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByRole('tab', { name: 'Cài đặt lớp' }).click();
  await expect(page.getByTestId('schedule-summary').first()).toContainText('Giai đoạn 1');
  await expect(page.getByTestId('class-side-students')).toContainText('An');
  await expect(page.getByTestId('class-side-sessions')).toContainText('(2)');
});

test('Giáo viên: ngăn bên sửa số điện thoại, gỡ và gán chủ nhiệm', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/giao-vien`);
  await page.getByTestId('staff-open').first().click();
  const drawer = page.getByTestId('teacher-drawer');
  await drawer.getByTestId('teacher-phone').fill('0901 234 567');
  await drawer.getByTestId('teacher-save').click();
  await expect(page.getByText('Đã lưu.')).toBeVisible();
  await drawer.getByTestId('teacher-homeroom').getByRole('button', { name: 'Gỡ' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gỡ' }).click();
  await expect(drawer.getByTestId('teacher-homeroom')).toContainText('Chưa chủ nhiệm');
  await drawer.getByTestId('teacher-add-class').selectOption(s.classId);
  await drawer.getByTestId('teacher-assign').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Giao chủ nhiệm' }).click();
  await expect(drawer.getByTestId('teacher-homeroom')).toContainText('Lớp 3A');
});

test('Hôm nay có lời chào, lối vào nhanh; học sinh nhập mã thấy lưới tên cùng màn', async ({
  page,
  browser,
}) => {
  const s = await freshSchool(['Nguyễn An']);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await expect(page.getByTestId('today-hello')).toContainText('Chào');
  await expect(page.getByTestId('today-quick').getByRole('link')).toHaveCount(4);
  const code = await startTodayLive(page, s);
  const kid = await (await browser.newContext()).newPage();
  await kid.goto('/#/hoc');
  await kid.getByLabel('Mã buổi').fill(code);
  await expect(kid.getByTestId('learn-names')).toBeVisible();
  await expect(kid.getByLabel('Mã buổi')).toBeVisible();
  await kid.getByRole('button', { name: 'Nguyễn An' }).click();
  await expect(kid.getByTestId('learn-who')).toContainText('Nguyễn An');
});

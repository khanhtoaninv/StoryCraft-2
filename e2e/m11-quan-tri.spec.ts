// Mốc 11 đợt 3 (0.11.3), bản 3.2 (D11: không PIN, không in thẻ): quản trị trường. Nhập 40 học sinh từ Excel
// → 40 dòng; tệp lỗi báo đúng dòng, không ghi gì; giáo viên không vào được màn "Trường"; nhập danh sách giáo viên ra link mời; khối, lớp, xóa có hỏi.
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

test('nhập 40 học sinh từ Excel: đủ 40 dòng; không có nút in thẻ', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByRole('tab', { name: 'Học sinh' }).click();
  await page.getByTestId('students-file').setInputFiles('e2e/data/hoc-sinh-40.xlsx');
  await expect(page.getByTestId('preview-row')).toHaveCount(40);
  await expect(page.getByTestId('import-errors')).toHaveCount(0);
  await page.getByTestId('import-save').click();
  await expect(page.getByTestId('student-row')).toHaveCount(40);
  await expect(page.getByRole('button', { name: /In .*thẻ/ })).toHaveCount(0);
  const qt = await as(s.admin.email);
  const list = await qt.get(`/schools/${s.sid}/classes/${s.classId}/students`);
  await qt.dispose();
  expect(list.students).toHaveLength(40);
  expect(list.students[0].name).toBe('Nguyễn Văn An');
});

test('tệp lỗi: báo đúng dòng theo tệp, không lưu được, máy chủ không có dòng nào', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByRole('tab', { name: 'Học sinh' }).click();
  await page.getByTestId('students-file').setInputFiles('e2e/data/hoc-sinh-loi.csv');
  await expect(page.getByTestId('import-errors')).toContainText('2 dòng lỗi');
  const rows = page.getByTestId('preview-row');
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(1)).toContainText('3'); // dòng 3 của tệp
  await expect(rows.nth(1)).toContainText('trùng với dòng 2');
  await expect(rows.nth(2)).toContainText('Thiếu họ tên.');
  await expect(page.getByTestId('import-save')).toBeDisabled();
  const qt = await as(s.admin.email);
  expect((await qt.get(`/schools/${s.sid}/classes/${s.classId}/students`)).students).toEqual([]);
  await qt.dispose();
});

test('giáo viên không vào được màn quản trị trường', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}`);
  await expect(page.getByTestId('denied')).toBeVisible();
  // Phiên 47: trang lớp dùng chung; chủ nhiệm xem được lớp của mình nhưng không có tab "Cài đặt lớp".
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await expect(page.getByTestId('class-page')).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Cài đặt lớp' })).toHaveCount(0);
  const gv = await as(s.teacher.email);
  expect(await gv.status('GET', `/schools/${s.sid}/members`)).toBe(403);
  expect(await gv.status('POST', `/schools/${s.sid}/classes`)).toBe(403);
  await gv.dispose();
});

test('nhập danh sách giáo viên (CSV) ra link mời; danh sách chờ nhận lời mời', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/giao-vien`);
  await expect(page.getByTestId('members-table')).toContainText(s.teacher.email);
  await page.getByTestId('staff-file').setInputFiles('e2e/data/giao-vien.csv');
  await expect(page.getByTestId('preview-row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Tạo 2 link mời' }).click();
  const box = page.getByRole('alertdialog').getByRole('textbox');
  await expect(box).toHaveValue(/ha\.e2e@truong\.vn.*#\/moi\/[0-9a-f]{48}/);
  expect((await box.inputValue()).match(/#\/moi\//g)).toHaveLength(2);
  await page.getByRole('button', { name: 'Đóng' }).click();
  await expect(page.getByTestId('pending-invites')).toContainText('minh.e2e@truong.vn');
  // Mốc 12 đợt 1: "Người soạn" trong tệp cũ thành giáo viên (12.6).
  await expect(page.getByTestId('pending-invites')).toContainText('Giáo viên');
});

test('thêm khối, thêm lớp; xóa lớp phải xác nhận', async ({ page }) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop`);
  await page.getByLabel('Tên khối mới').fill('Khối 5');
  await page.getByRole('button', { name: 'Thêm khối' }).click();
  // Lớp mới lập bằng trình 4 bước (có test riêng); ở đây tạo qua API rồi kiểm bảng và xóa.
  const qt = await as(s.admin.email);
  await qt.post(`/schools/${s.sid}/classes`, { name: '5B' });
  await qt.dispose();
  await page.reload();
  const row = page.getByTestId('class-row').filter({ hasText: /^5B/ });
  await expect(row).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('class-row')).toHaveCount(2);
  // Phiên 47: xóa lớp nằm ở "Cài đặt lớp" của Trang lớp.
  await row.click();
  await page.getByRole('tab', { name: 'Cài đặt lớp' }).click();
  await page.getByTestId('class-delete').click();
  await page.getByRole('button', { name: 'Thôi' }).click();
  await page.getByTestId('class-delete').click();
  await page.getByRole('button', { name: 'Xóa lớp', exact: true }).click();
  await page.goto(`/#/truong/${s.sid}/lop`);
  await expect(page.getByTestId('class-row')).toHaveCount(1);
});

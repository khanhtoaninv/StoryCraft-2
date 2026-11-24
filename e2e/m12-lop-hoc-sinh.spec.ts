// Mốc 12 đợt 4: lớp và hồ sơ học sinh (ảnh phác "Trang lớp", "Hồ sơ học sinh", "Nhập từ Excel"). Điều hành
// nhập học sinh của trường từ tệp (lớp không bắt buộc, dòng trùng gộp một hồ sơ), sửa hồ sơ, đặt lại PIN 2
// lần bấm, đổi chủ nhiệm (giáo viên cũ mất quyền ngay), lưu trữ lớp (chỉ xem).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage, PASS } from './m11Kit';

const CSV = Buffer.from(
  [
    'Họ tên;Ngày sinh;Phụ huynh;Điện thoại;Lớp',
    'Ngô Bảo An;12/03/2017;Ngô Thị Hoa;0901111111;3A',
    'Lý Gia Hân;05/07/2017;Lý Văn Tài;0902222222;',
    'ngô bảo an;12/3/2017;Ngô Thị Hoa;0901111111;',
    '',
  ].join('\n'),
);

test('nhập học sinh của trường từ tệp: dòng trùng gộp một hồ sơ; lớp không bắt buộc; dòng lỗi chặn lưu', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}`);
  await page.getByRole('tab', { name: 'Nhập từ Excel' }).click();
  // Tệp có dòng lỗi: không lưu được.
  await page.getByTestId('school-students-file').setInputFiles({
    name: 'loi.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('Họ tên;Ngày sinh;Lớp\n;01/01/2017;\nTrịnh Khôi;31/02/2016;\n'),
  });
  await expect(page.getByTestId('import-errors')).toContainText('2 dòng lỗi');
  await expect(page.getByTestId('school-import-save')).toBeDisabled();
  // Tệp đúng: dòng 4 trùng dòng 2 (cùng tên, ngày sinh) thì gộp.
  await page.getByTestId('school-students-file').setInputFiles({
    name: 'hoc-sinh.csv',
    mimeType: 'text/csv',
    buffer: CSV,
  });
  const rows = page.getByTestId('preview-row');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(2)).toContainText('Trùng dòng 2');
  await expect(rows.nth(1)).toContainText('Chưa xếp lớp');
  await page.getByTestId('school-import-save').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gộp và lưu' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Đã lưu 2 hồ sơ mới');
  await page.getByRole('button', { name: 'In 2 thẻ' }).click();
  await expect(page.getByTestId('login-card')).toHaveCount(2);
  const qt = await as(s.admin.email);
  const all = (await qt.get(`/schools/${s.sid}/students`)) as any[];
  expect(all.map((x) => x.name).sort()).toEqual(['Lý Gia Hân', 'Ngô Bảo An']);
  expect(all.find((x) => x.name === 'Ngô Bảo An').classes).toEqual([s.classId]);
  expect(all.find((x) => x.name === 'Lý Gia Hân').classes).toEqual([]);
  await qt.dispose();
});

test('hồ sơ học sinh: sửa liên hệ phụ huynh; đặt lại PIN 2 lần bấm, PIN mới vào được buổi', async ({
  page,
}) => {
  const s = await freshSchool(['Lê Thu']);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}`);
  await page.getByRole('tab', { name: 'Học sinh' }).click();
  await page.getByTestId('school-student').filter({ hasText: 'Lê Thu' }).click();
  const card = page.getByTestId('student-profile');
  await card.getByLabel('Điện thoại phụ huynh').fill('0903333333');
  await card.getByLabel('Ngày sinh (dd/mm/yyyy)').fill('2/9/2017');
  await card.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Đã lưu hồ sơ.')).toBeVisible();
  const qt = await as(s.admin.email);
  const prof = await qt.get(`/schools/${s.sid}/students/${s.students[0].id}`);
  expect(prof).toMatchObject({
    profile: { birth: '02/09/2017' },
    parentContact: { phone: '0903333333' },
  });
  let clicks = 0;
  const btn = card.getByRole('button', { name: 'Đặt lại PIN' });
  await btn.click();
  clicks++;
  await page.getByRole('alertdialog').getByRole('button', { name: 'Đặt lại' }).click();
  clicks++;
  expect(clicks).toBeLessThanOrEqual(2);
  const pin = (await card.getByTestId('new-pin').textContent())!.trim();
  expect(pin).toMatch(/^\d{4}$/);
  const gv = await as(s.teacher.email);
  const { joinCode } = await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`);
  const r = await page.request.post('/api/v1/hoc/vao', {
    data: { code: joinCode, student: s.students[0].id, pin },
  });
  expect(r.status()).toBe(200);
  await gv.post(`/schools/${s.sid}/classes/${s.classId}/live/end`);
  await gv.dispose();
  await qt.dispose();
});

test('đổi chủ nhiệm ở trang lớp: giáo viên cũ mất quyền ngay; lưu trữ lớp thì chỉ xem', async ({
  page,
}) => {
  const s = await freshSchool(['Mai Phương']);
  // Giáo viên thứ hai của trường.
  const qt = await as(s.admin.email);
  const inv = await qt.post(`/schools/${s.sid}/invites`, {
    name: 'Cô Lan',
    email: `lan-${s.sid}@e2e.local`,
    role: 'teacher',
  });
  const r = await page.request.post(`/api/v1/invites/${inv.invites[0].token}/accept`, {
    data: { password: PASS },
  });
  expect(r.ok()).toBe(true);
  await page.context().clearCookies();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByLabel('Giáo viên chủ nhiệm').selectOption({ label: 'Cô Lan' });
  await expect(page.getByRole('alertdialog')).toContainText('mất quyền với lớp ngay');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Giao chủ nhiệm' }).click();
  await expect(page.getByText('Đã đổi chủ nhiệm.')).toBeVisible();
  const old = await as(s.teacher.email);
  expect(await old.status('GET', `/schools/${s.sid}/classes/${s.classId}/students`)).toBe(403);
  await old.dispose();
  const lan = await as(`lan-${s.sid}@e2e.local`);
  expect(await lan.status('GET', `/schools/${s.sid}/classes/${s.classId}/students`)).toBe(200);
  // Lưu trữ lớp: hỏi, rồi chỉ xem.
  await page.getByRole('button', { name: 'Lưu trữ lớp…' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Lưu trữ lớp' }).click();
  await expect(page.getByTestId('class-archived')).toBeVisible();
  await expect(page.getByLabel('Họ tên học sinh mới')).toHaveCount(0);
  expect(await lan.status('POST', `/schools/${s.sid}/classes/${s.classId}/live`)).toBe(409);
  await page.getByRole('button', { name: 'Mở lại lớp' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Mở lại' }).click();
  await expect(page.getByTestId('class-archived')).toHaveCount(0);
  await lan.dispose();
  await qt.dispose();
});

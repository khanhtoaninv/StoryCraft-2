// Mốc 12 đợt 5: lịch lớp, buổi tự sinh, buổi nghỉ, dạy thay, nhập lịch từ Excel (SPEC §11.4 bản 3.0).
// Vận hành lập lịch ở trang lớp → buổi theo kế hoạch hiện ngay; cho nghỉ một buổi (hỏi) → ghi "Nghỉ";
// phân công dạy thay; chủ nhiệm thấy buổi ở "Lớp học" và đổi lesson (ôn tập).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const later = (days: number) => {
  const d = new Date(Date.now() + 7 * 3_600_000 + days * 86_400_000);
  return d.toISOString().slice(0, 10);
};

test('Vận hành lập lịch tuần ở trang lớp → sinh buổi; cho nghỉ một buổi (hỏi); phân công dạy thay', async ({
  page,
}) => {
  const s = await freshSchool(['Hà An']);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByRole('tab', { name: 'Cài đặt lớp' }).click();
  const sch = page.getByTestId('class-schedule');
  await sch.getByRole('button', { name: 'Thêm dòng lịch' }).click();
  await sch.getByLabel('Thứ', { exact: true }).selectOption({ label: 'Thứ 4' });
  await sch.getByLabel('Giờ').fill('17:30');
  await sch.getByLabel('Từ ngày').fill(later(1));
  await sch.getByLabel('Đến ngày').fill(later(28));
  await page.getByTestId('schedule-save').click();
  // Phiên 47: buổi xem ở tab "Buổi học"; bấm một buổi mở ngăn chi tiết (cho nghỉ, dạy thay).
  await page.getByRole('tab', { name: 'Hành trình' }).click();
  const rows = page.getByTestId('session-row');
  await expect(rows).toHaveCount(4);
  await expect(rows.first()).toContainText('17:30');
  await expect(rows.first()).toHaveAttribute('data-status', 'planned');
  // Nghỉ buổi đầu: hỏi trước, ghi "Nghỉ", khôi phục được.
  await rows.first().click();
  await page.getByRole('button', { name: 'Cho nghỉ buổi này…' }).click();
  await expect(page.getByRole('alertdialog')).toContainText('Buổi giữ trong lịch, ghi là nghỉ');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Nghỉ buổi này' }).click();
  await expect(rows.first()).toHaveAttribute('data-status', 'cancelled');
  await page.getByRole('button', { name: 'Khôi phục buổi' }).click();
  await expect(rows.first()).toHaveAttribute('data-status', 'planned');
  await page.keyboard.press('Escape');
  // Dạy thay: chọn giáo viên của trường cho hàng thứ hai (danh sách mới nhất trước, API theo ngày tăng dần).
  await rows.nth(1).click();
  await page.getByLabel('Dạy thay').selectOption({ index: 1 });
  await expect(page.getByLabel('Dạy thay')).toHaveValue(s.teacher.id);
  const qt = await as(s.admin.email);
  const list = (await qt.get(`/schools/${s.sid}/classes/${s.classId}/sessions`)) as any[];
  const sub = list.at(-2);
  expect(sub.substituteId).toBe(s.teacher.id);
  expect(sub.editUntil).toBeGreaterThan(sub.scheduledAt);
  await qt.dispose();
});

test('chủ nhiệm xem buổi ở "Lớp học" và đổi lesson thành ôn tập', async ({ page }) => {
  const s = await freshSchool();
  const qt = await as(s.admin.email);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/schedules`, {
    schedules: [
      {
        weekday: 6,
        start: '09:00',
        minutes: 60,
        branchIds: [],
        mode: 'remote',
        fromDate: later(1),
        toDate: later(14),
      },
    ],
  });
  await qt.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  const rows = page.getByTestId('session-row');
  await expect(rows).toHaveCount(2);
  await rows.first().click();
  await expect(page.getByLabel('Hình thức')).toHaveValue('remote');
  await expect(page.getByTestId('panel-lesson')).toContainText('Chưa có bài');
  // Thể loại buổi đã gỡ khỏi tab Thông tin (bản phác 13a); tên buổi học đặt ở ô "Tên buổi học".
  await page.getByTestId('sb-title').fill('Ôn tập Unit 1');
  await page.getByTestId('sb-title').blur();
  await expect(page.getByTestId('panel-lesson')).toContainText('Ôn tập');
  // Giáo viên không lập lịch, không cho nghỉ buổi.
  await expect(page.getByRole('button', { name: 'Cho nghỉ buổi này…' })).toHaveCount(0);
});

test('nhập lịch lớp từ Excel: xem trước, dòng lỗi chặn lưu; lưu thì lớp có buổi', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/nhap`);
  const [d1, d2] = [later(1), later(14)].map((d) => d.split('-').reverse().join('/'));
  await page.getByTestId('schedule-file').setInputFiles({
    name: 'lich-loi.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      `Lớp;Thứ;Giờ;Số phút;Nhánh;Hình thức;Từ ngày;Đến ngày\n3A;9;08:00;90;;;${d1};${d2}\n`,
    ),
  });
  await expect(page.getByTestId('schedule-preview')).toContainText('1 dòng lỗi');
  await expect(page.getByTestId('schedule-import-save')).toBeDisabled();
  await page.getByTestId('schedule-file').setInputFiles({
    name: 'lich.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      `Lớp;Thứ;Giờ;Số phút;Nhánh;Hình thức;Từ ngày;Đến ngày\n3A;2;08:00;90;;Tại lớp;${d1};${d2}\n3A;CN;08:00;90;;Kết hợp;${d1};${d2}\n`,
    ),
  });
  await page.getByTestId('schedule-import-save').click();
  await expect(page.getByText(/Đã nhập lịch 1 lớp/)).toBeVisible();
  const qt = await as(s.admin.email);
  const list = (await qt.get(`/schools/${s.sid}/classes/${s.classId}/sessions`)) as any[];
  // 14 ngày liền: đúng 2 Thứ 2 và 2 Chủ nhật.
  expect(list).toHaveLength(4);
  await qt.dispose();
});

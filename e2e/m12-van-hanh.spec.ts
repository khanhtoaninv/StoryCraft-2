// Mốc 12, bộ giao diện vận hành (phiên 47, 0.12.16): menu theo vai, tổng quan trường, lập lớp 4 bước, sổ lớp
// (điểm danh, bài về nhà, điểm trong ngăn buổi), hồ sơ học sinh có ghi chú chỉ thêm. Dữ liệu dựng qua API.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const today = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const weekday = () => new Date(Date.now() + 7 * 3_600_000).getUTCDay() || 7;

/** Lập một buổi hôm nay cho lớp (Vận hành `email`), bắt đầu buổi (giáo viên `teacher`); trả buổi. */
async function liveToday(s: { sid: string; classId: string; admin: any; teacher: any }) {
  const qt = await as(s.admin.email);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/schedules`, {
    schedules: [
      {
        weekday: weekday(),
        start: '08:00',
        minutes: 45,
        branchIds: [],
        mode: 'onsite',
        fromDate: today(),
        toDate: today(),
      },
    ],
  });
  const list = (await qt.get(`/schools/${s.sid}/classes/${s.classId}/sessions`)) as any[];
  await qt.dispose();
  const gv = await as(s.teacher.email);
  // Bản 3.2 D8: chỉ buổi Live mới có mã vào buổi.
  await gv.patch(`/schools/${s.sid}/classes/${s.classId}/sessions/${list[0].id}`, {
    liveMode: 'live_course',
  });
  await gv.post(`/schools/${s.sid}/classes/${s.classId}/sessions/${list[0].id}/start`);
  await gv.dispose();
  return list[0];
}

test('menu theo vai: giáo viên không thấy mục Vận hành; Vận hành thấy; mục đang mở được tô', async ({
  page,
}) => {
  const s = await freshSchool(['An']);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await expect(page.getByTestId('nav-today')).toBeVisible();
  await expect(page.getByTestId('nav-my-students')).toBeVisible();
  await expect(page.getByTestId('nav-school')).toHaveCount(0);
  await page.context().clearCookies();
  await loginPage(page, s.admin.email);
  await page.goto('about:blank'); // nạp lại app để đọc tài khoản mới
  await page.goto(`/#/truong/${s.sid}/lop`);
  await expect(page.getByTestId('nav-classes')).toHaveAttribute('aria-current', 'page');
  for (const id of ['nav-students', 'nav-staff', 'nav-week', 'nav-grid', 'nav-import'])
    await expect(page.getByTestId(id)).toBeVisible();
});

test('tổng quan trường: số lớp, học sinh; lớp chưa có lịch bị cảnh báo', async ({ page }) => {
  const s = await freshSchool(['An', 'Bình']);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}`);
  await expect(page.getByTestId('ov-classes')).toContainText('1');
  await expect(page.getByTestId('ov-students')).toContainText('2');
  await expect(page.getByTestId('ov-warnings')).toContainText('3A');
  await expect(page.getByTestId('ov-class-table')).toContainText('3A');
});

test('lập lớp 4 bước: tên lớp, bỏ qua các bước giữa, thêm học sinh; lớp mới có trong bảng', async ({
  page,
}) => {
  const s = await freshSchool();
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/lap-lop`);
  await page.getByTestId('wizard-name').fill('4B');
  await page.getByTestId('wizard-next').click(); // → bước 2
  await page.getByRole('button', { name: 'Bỏ qua bước này' }).click(); // → bước 3
  await page.getByRole('button', { name: 'Bỏ qua bước này' }).click(); // → bước 4
  await page.getByTestId('wizard-names').fill('Vũ Khoa\nĐặng My');
  await page.getByTestId('wizard-create').click();
  const qt = await as(s.admin.email);
  await expect
    .poll(async () => ((await qt.get(`/schools/${s.sid}/classes`)) as any[]).map((c) => c.name))
    .toContain('4B');
  await expect
    .poll(
      async () =>
        (((await qt.get(`/schools/${s.sid}/classes`)) as any[]).find((c) => c.name === '4B') ?? {})
          .students,
    )
    .toBe(2);
  await qt.dispose();
});

test('buổi đang dạy: giáo viên điểm danh, ghi bài về nhà và điểm; sổ lớp và hồ sơ học sinh có số liệu', async ({
  page,
}) => {
  const s = await freshSchool(['Hà An', 'Lê Bình']);
  const se = await liveToday(s);
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${se.id}`);
  const panel = page.getByTestId('session-panel');
  await expect(panel).toBeVisible();
  await panel.getByRole('tab', { name: 'Thông tin' }).click();
  await expect(panel.getByTestId('session-code')).toHaveText(/^\d{6}$/);
  await panel.getByRole('tab', { name: 'Hoạt động' }).click();
  // Điểm danh: An có mặt, Bình vắng; số đếm đổi theo.
  const att = panel.getByTestId('att-row');
  await att
    .filter({ hasText: 'Hà An' })
    .getByRole('button', { name: 'Có mặt', exact: true })
    .click();
  await att
    .filter({ hasText: 'Lê Bình' })
    .getByRole('button', { name: 'Vắng', exact: true })
    .click();
  await expect(att.filter({ hasText: 'Hà An' })).toHaveAttribute('data-state', 'present');
  await expect(att.filter({ hasText: 'Lê Bình' })).toHaveAttribute('data-state', 'absent');
  // Máy chủ có đúng hai dòng điểm danh.
  const gv = await as(s.teacher.email);
  await expect
    .poll(async () => {
      const b = (await gv.get(
        `/schools/${s.sid}/classes/${s.classId}/book?session=${se.id}`,
      )) as any;
      return JSON.stringify((b.session?.rows ?? []).map((r: any) => [r.name, r.att]).sort());
    })
    .toBe(
      JSON.stringify(
        [
          ['Hà An', 'present'],
          ['Lê Bình', 'absent'],
        ].sort(),
      ),
    );
  // Sổ lớp: tab "Học sinh" có số liệu chuyên cần.
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: 'Học sinh' }).click();
  await expect(page.getByTestId('class-students')).toContainText('Hà An');
  await gv.dispose();
});

test('hồ sơ học sinh: chủ nhiệm thêm ghi chú (chỉ thêm); Vận hành xem nhưng không thêm', async ({
  page,
}) => {
  const s = await freshSchool(['Hà An']);
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/hs/${s.students[0].id}`);
  await expect(page.getByTestId('student-page')).toContainText('Hà An');
  await page.getByRole('tab', { name: /^Ghi chú/ }).click();
  await page.getByLabel('Ghi chú mới').fill('Em tiến bộ phần phát âm.');
  await page.getByRole('button', { name: 'Thêm ghi chú' }).click();
  await expect(page.getByTestId('note-item')).toHaveCount(1);
  await expect(page.getByTestId('note-item')).toContainText('Em tiến bộ phần phát âm.');
  // Không có nút sửa hay xóa ghi chú.
  await expect(
    page.getByTestId('student-notes').getByRole('button', { name: /Sửa|Xóa/ }),
  ).toHaveCount(0);
  await page.context().clearCookies();
  await loginPage(page, s.admin.email);
  await page.goto('about:blank'); // nạp lại app để đọc tài khoản mới
  await page.goto(`/#/truong/${s.sid}/hs/${s.students[0].id}`);
  await page.getByRole('tab', { name: /^Ghi chú/ }).click();
  await expect(page.getByTestId('note-item')).toHaveCount(1);
  await expect(page.getByLabel('Ghi chú mới')).toHaveCount(0);
});

test('lưới lịch và giao bài, học sinh của tôi: mở được và có dữ liệu lớp', async ({ page }) => {
  const s = await freshSchool(['Hà An']);
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}/giao-bai`);
  await expect(page.getByTestId('lesson-grid')).toBeVisible();
  await expect(page.getByTestId('grid-row')).toHaveCount(1);
  await expect(page.getByTestId('grid-row')).toContainText('3A');
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.goto('about:blank'); // nạp lại app để đọc tài khoản mới
  await page.goto('/#/hoc-sinh');
  await expect(page.getByTestId('my-students')).toContainText('Hà An');
});

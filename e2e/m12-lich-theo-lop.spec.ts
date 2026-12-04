// Lịch dạy theo lớp: hàng là lớp, cột là thứ; bấm tên lớp đi tới lớp, bấm buổi mở khung nổi và đóng thì về lại
// trang lịch; buổi đã Chốt có dấu tích xanh (Xong); đang Live hoặc chưa chốt trong ngày thì chưa có dấu.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const today = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const weekday = () => new Date(Date.now() + 7 * 3_600_000).getUTCDay() || 7;

test('lịch tuần theo lớp: tên lớp, khung nổi đóng về lịch, dấu trạng thái', async ({ page }) => {
  const s = await freshSchool(['An']);
  const qt = await as(s.admin.email);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/schedules`, {
    schedules: [
      {
        weekday: weekday(),
        start: '23:50',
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
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  const table = page.getByTestId('week-table');
  await expect(table).toBeVisible();
  await expect(table.getByRole('columnheader', { name: 'Lớp' })).toBeVisible();
  await expect(page.getByTestId('week-item')).toHaveCount(1);
  await expect(page.getByTestId('sess-mark')).toHaveCount(0);
  // Bấm buổi: khung nổi; đóng thì vẫn ở trang lịch.
  await page.getByTestId('week-open').click();
  await expect(page.getByTestId('session-panel')).toBeVisible();
  await page.getByTestId('panel-exit').click();
  await expect(page.getByTestId('session-panel')).toHaveCount(0);
  await expect(page).toHaveURL(/#\/hom-nay/);
  await expect(page.getByTestId('week-table')).toBeVisible();
  // Bắt đầu rồi kết thúc Live qua máy chủ: chưa có dấu; chỉ Chốt buổi mới là Xong (dấu tích xanh).
  const gv = await as(s.teacher.email);
  const base = `/schools/${s.sid}/classes/${s.classId}/sessions/${list[0].id}`;
  await gv.post(`${base}/start`, {});
  await page.reload();
  await expect(page.getByTestId('sess-mark')).toHaveCount(0);
  await gv.post(`${base}/end`, {});
  await page.reload();
  await expect(page.getByTestId('sess-mark')).toHaveCount(0);
  await gv.put(`${base}/records`, {
    attendance: s.students.map((x: { id: string }) => ({ studentId: x.id, state: 'present' })),
  });
  await gv.put(`${base}/summary`, { text: 'Cả lớp tập trung.', close: true });
  await gv.dispose();
  await page.reload();
  await expect(page.getByTestId('sess-mark')).toHaveAttribute('data-status', 'done');
  // Tên lớp dẫn tới trang lớp.
  await page.getByTestId('week-class').click();
  await expect(page).toHaveURL(new RegExp(`#/truong/${s.sid}/lop/${s.classId}`));
});

test('thanh lịch: nút icon trước / sau, chip tháng có tên lớp bên trái và giờ bên phải', async ({
  page,
}) => {
  const s = await freshSchool();
  const qt = await as(s.admin.email);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/schedules`, {
    schedules: [
      {
        weekday: weekday(),
        start: '23:50',
        minutes: 45,
        branchIds: [],
        mode: 'onsite',
        fromDate: today(),
        toDate: today(),
      },
    ],
  });
  await qt.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  const week = page.getByTestId('week');
  await expect(week.getByTestId('cal-prev')).toHaveAccessibleName('Tuần trước');
  await expect(week.getByTestId('cal-next')).toHaveAccessibleName('Tuần sau');
  await expect(week.getByTestId('cal-prev')).toHaveText('');
  await page.getByRole('button', { name: 'Tháng', exact: true }).click();
  const chip = page.getByTestId('month-item');
  await expect(chip).toHaveCount(1);
  const cls = chip.locator('.cal-chip__cls');
  const time = chip.locator('.cal-chip__open');
  await expect(cls).toBeVisible();
  const [c, t, box] = await Promise.all([
    cls.boundingBox(),
    time.boundingBox(),
    chip.boundingBox(),
  ]);
  expect(c!.x).toBeLessThan(t!.x);
  expect(c!.x - box!.x).toBeLessThan(12);
  expect(box!.x + box!.width - (t!.x + t!.width)).toBeLessThan(30);
});

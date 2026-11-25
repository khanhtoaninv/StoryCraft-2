// S5 (phiên 47): diễn tập học kỳ thu nhỏ rút gọn, chạy liền một mạch qua các vai trên một trường mới:
// Học vụ duyệt bài, dựng giáo trình (1 lesson 2 buổi) → Vận hành gán giáo trình, lịch → giáo viên chuẩn bị,
// dạy một lối, ghi sổ → sự cố: buổi quên chốt (nhắc, ghi bù), dạy thay theo khoảng → cuối: Hành trình, hồ sơ.
// Bản đầy đủ 4 tuần người dùng đi tay theo thẻ "Hướng dẫn diễn tập" (demo bước 6).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

test('diễn tập rút gọn: giáo trình → lịch → dạy → sự cố → xem lại', async ({ page }) => {
  test.setTimeout(120_000);
  const s = await freshSchool(['Nguyễn An', 'Trần Bình']);
  // Học vụ (dữ liệu thử): giáo trình 2 lesson (dạng cũ có số buổi: thành định mức Unit 3).
  const hv = await as('hocvu@thu.local').catch(() => null);
  test.skip(!hv, 'dữ liệu thử chưa có tài khoản Học vụ');
  const lib = ((await hv!.get('/lib/library')) as any[]).filter((x) => x.kind === 'course');
  test.skip(lib.length < 2, 'thư viện chưa đủ bài');
  const cu = await hv!.post('/curricula', { name: `Diễn tập ${Date.now()}` });
  await hv!.put(`/curricula/${cu.id}`, {
    name: cu.name,
    units: [
      {
        id: 'u1',
        name: 'Unit 1',
        lessons: [lib[0].originId ?? lib[0].id, lib[1].originId ?? lib[1].id],
        counts: [2, 1],
      },
    ],
  });
  await hv!.dispose();
  const qt = await as(s.admin.email);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/curricula`, {
    curricula: [{ curriculumId: cu.id, isDefault: true }],
  });
  await qt.dispose();
  const list = await sessionsOn(s, [-1, 1, 2, 3]);
  // Bản 3.2 (D2): bỏ số buổi của lesson (gộp thành định mức Unit): buổi 1 bài đầu, buổi 2 bài sau, buổi 3 hết.
  const titles = list.map((x: any) => x.lesson.items[0]?.ref ?? null);
  expect(titles[1]).not.toBe(titles[0]);
  expect(titles[2]).toBeNull();
  // Vận hành nhắc chốt buổi hôm qua; giáo viên ghi bù.
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}`);
  await page.getByTestId('remind-close').first().click();
  await expect(page.getByTestId('ov-warnings')).toContainText('hết bài');
  await page.getByTestId('warn-academic').first().click();
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await page.getByTestId('backlog-notice').getByRole('link', { name: 'Xử lý' }).click();
  await page.getByTestId('panel-late').click();
  await page.getByRole('button', { name: 'Ghi sổ buổi này' }).last().click();
  await page.getByRole('button', { name: /còn lại là có mặt/ }).click();
  await page.getByRole('button', { name: 'Đóng' }).first().click();
  await expect(page.getByTestId('session-result').first()).toContainText('Có mặt 2/2');
  // Xem lại hồ sơ một em.
  await page.goto(`/#/truong/${s.sid}/hs/${s.students[0].id}`);
  await expect(page.getByText('Nguyễn An').first()).toBeVisible();
});

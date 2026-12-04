// S5 (phiên 47): diễn tập học kỳ thu nhỏ rút gọn, chạy liền một mạch qua các vai trên một trường mới:
// Học vụ duyệt bài, dựng giáo trình (1 lesson 2 buổi) → Vận hành gán giáo trình, lịch → giáo viên chuẩn bị,
// dạy một lối, ghi sổ → sự cố: buổi quên chốt (nhắc, ghi bù), dạy thay theo khoảng → cuối: Hành trình, hồ sơ.
// Bản đầy đủ 4 tuần người dùng đi tay theo thẻ "Hướng dẫn diễn tập" (demo bước 6).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';
import { approvedLesson, unitOf } from './m12UiKit';

test('diễn tập rút gọn: giáo trình → lịch → dạy → sự cố → xem lại', async ({ page }) => {
  test.setTimeout(120_000);
  const s = await freshSchool(['Nguyễn An', 'Trần Bình']);
  // Học vụ duyệt hai bài rồi dựng giáo trình hai lesson.
  const one = await approvedLesson(s.teacher.email, 'Diễn tập một');
  const two = await approvedLesson(s.teacher.email, 'Diễn tập hai');
  const hv = await as('hocvu@thu.local');
  const cu = await hv.post('/curricula', { name: `Diễn tập ${Date.now()}` });
  const lessons = [
    { name: 'Lesson một', items: [one] },
    { name: 'Lesson hai', items: [two] },
  ];
  await hv.put(`/curricula/${cu.id}`, { name: cu.name, units: [unitOf('u1', lessons)] });
  await hv.dispose();
  const qt = await as(s.admin.email);
  await qt.put(`/schools/${s.sid}/classes/${s.classId}/curricula`, {
    curricula: [{ curriculumId: cu.id, isDefault: true }],
  });
  await qt.dispose();
  const list = await sessionsOn(s, [-1, 1, 2, 3]);
  // 0.13.9: bỏ tự gán bài: buổi chưa chọn bài thì chưa có bài (không còn cảnh báo "hết bài").
  const titles = list.map((x: any) => x.lesson.items[0]?.ref ?? null);
  expect(titles.every((t: string | null) => t === null)).toBe(true);
  // Vận hành nhắc chốt buổi hôm qua; giáo viên ghi sổ và Chốt buổi.
  await loginPage(page, s.admin.email);
  await page.goto(`/#/truong/${s.sid}`);
  await page.getByTestId('remind-close').first().click();
  await page.context().clearCookies();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await page.getByTestId('backlog-session').first().locator('a').click();
  // Việc tồn mở thẳng tab Hoạt động của buổi quá giờ: nhập tự do, rồi Chốt buổi.
  await page.getByRole('button', { name: /còn lại là có mặt/ }).click();
  await page.getByTestId('after-summary').fill('Cả lớp tập trung.');
  await page.getByTestId('after-summary').blur();
  await page.getByTestId('after-close').click();
  await expect(page.getByTestId('after-bar')).toContainText('Xong');
  await page.getByTestId('panel-exit').click();
  await page.goto('/#/hom-nay');
  await expect(page.locator('[data-testid="backlog-session"][data-what="hoat-dong"]')).toHaveCount(
    0,
  );
  // Xem lại hồ sơ một em.
  await page.goto(`/#/truong/${s.sid}/hs/${s.students[0].id}`);
  await expect(page.getByText('Nguyễn An').first()).toBeVisible();
});

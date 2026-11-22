// Mốc 11 đợt 4 (0.11.4): học sinh vào lớp. Giáo viên mở buổi một chạm; học sinh vào bằng mã lớp + tên +
// PIN dưới 30 giây (gõ theo tốc độ người); link QR điền sẵn lớp và tên; sai 5 lần bị khóa; lớp chưa mở
// buổi thì không vào được; buổi kết thúc thì phiên học sinh hết.
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const NAMES = ['Lê Thu', 'Phạm Nam', 'Trần Ánh'];

async function openLive(page: Page, email: string) {
  await loginPage(page, email);
  await page.goto('/#/lop');
  let clicks = 0;
  await page.getByRole('button', { name: 'Mở buổi' }).click();
  clicks++;
  await expect(page.getByTestId('live-badge')).toBeVisible();
  expect(clicks).toBe(1);
}

test('giáo viên mở buổi 1 chạm; học sinh vào bằng mã lớp + tên + PIN dưới 30 giây', async ({
  page,
  browser,
}) => {
  const s = await freshSchool(NAMES);
  await openLive(page, s.teacher.email);
  await expect(page.getByTestId('my-class-code')).toHaveText(s.joinCode);

  const ctx = await browser.newContext();
  const hs = await ctx.newPage();
  const t0 = Date.now();
  await hs.goto('/#/hoc');
  await hs.getByLabel('Mã lớp').pressSequentially(s.joinCode, { delay: 150 });
  await hs.getByRole('button', { name: 'Tiếp' }).click();
  await hs.getByRole('button', { name: 'Phạm Nam' }).click();
  await hs.getByLabel('PIN').pressSequentially(s.students[1].pin, { delay: 200 });
  await hs.getByRole('button', { name: 'Vào lớp' }).click();
  await expect(hs.getByTestId('learn-in')).toContainText('Phạm Nam');
  const ms = Date.now() - t0;
  expect(ms).toBeLessThan(30_000);
  test.info().annotations.push({ type: 'thời gian vào lớp', description: `${ms} ms` });

  // Buổi kết thúc thì phiên hết: về màn nhập mã, báo rõ.
  await page.getByRole('button', { name: 'Kết thúc buổi' }).click();
  await expect(hs.getByTestId('learn-msg')).toHaveText('Buổi đã kết thúc.', { timeout: 10_000 });
  await expect(hs.getByLabel('Mã lớp')).toBeVisible();
  await ctx.close();
});

test('link trên QR điền sẵn lớp và tên, chỉ còn nhập PIN; "Đổi người" về đầu', async ({ page }) => {
  const s = await freshSchool(NAMES);
  const gv = await as(s.teacher.email);
  await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`);
  await gv.dispose();
  await page.goto(`/#/hoc?c=${s.joinCode}&s=${s.students[2].id}`);
  await expect(page.getByTestId('learn-who')).toContainText('Trần Ánh');
  await page.getByLabel('PIN').fill(s.students[2].pin);
  await page.getByRole('button', { name: 'Vào lớp' }).click();
  await expect(page.getByTestId('learn-in')).toContainText('Trần Ánh');
  // Tải lại trang vẫn trong buổi (cùng thẻ trình duyệt).
  await page.reload();
  await expect(page.getByTestId('learn-in')).toBeVisible();
  await page.getByRole('button', { name: 'Đổi người' }).click();
  await expect(page.getByLabel('Mã lớp')).toBeVisible();
});

test('sai PIN 5 lần thì khóa 1 phút; giáo viên đặt lại PIN thì vào được', async ({ page }) => {
  const s = await freshSchool(NAMES);
  const gv = await as(s.teacher.email);
  await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`);
  await page.goto(`/#/hoc?c=${s.joinCode}&s=${s.students[0].id}`);
  const wrong = s.students[0].pin === '0000' ? '1111' : '0000';
  for (let i = 1; i <= 4; i++) {
    await page.getByLabel('PIN').fill(wrong);
    await page.getByRole('button', { name: 'Vào lớp' }).click();
    await expect(page.getByTestId('learn-msg')).toHaveText(`PIN chưa đúng. Còn ${5 - i} lần thử.`);
  }
  await page.getByLabel('PIN').fill(wrong);
  await page.getByRole('button', { name: 'Vào lớp' }).click();
  await expect(page.getByTestId('learn-msg')).toHaveText('Sai 5 lần. Thử lại sau 1 phút.');
  await page.getByLabel('PIN').fill(s.students[0].pin);
  await page.getByRole('button', { name: 'Vào lớp' }).click();
  await expect(page.getByTestId('learn-msg')).toHaveText('Sai 5 lần. Thử lại sau 1 phút.');
  const reset = await gv.post(`/schools/${s.sid}/students/${s.students[0].id}/pin`);
  await gv.dispose();
  await page.getByLabel('PIN').fill(reset.pin);
  await page.getByRole('button', { name: 'Vào lớp' }).click();
  await expect(page.getByTestId('learn-in')).toBeVisible();
});

test('lớp chưa mở buổi: mã lớp không mở được gì; mã sai báo rõ', async ({ page }) => {
  const s = await freshSchool(NAMES);
  await page.goto('/#/hoc');
  await page.getByLabel('Mã lớp').fill(s.joinCode);
  await page.getByRole('button', { name: 'Tiếp' }).click();
  await expect(page.getByTestId('learn-msg')).toHaveText(
    'Lớp chưa vào buổi. Chờ giáo viên mở buổi.',
  );
  await page.getByLabel('Mã lớp').fill('000000');
  await page.getByRole('button', { name: 'Tiếp' }).click();
  await expect(page.getByTestId('learn-msg')).toHaveText('Mã lớp không đúng. Kiểm tra lại 6 số.');
});

test('giáo viên đặt lại PIN cho học sinh lớp mình ở "Lớp của tôi" trong 2 lần bấm', async ({
  page,
}) => {
  const s = await freshSchool(NAMES);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/lop');
  await page.getByRole('button', { name: 'Học sinh', exact: true }).click();
  const row = page.getByTestId('student-row').filter({ hasText: 'Lê Thu' });
  await row.getByRole('button', { name: 'Đặt lại PIN' }).click();
  await page.getByRole('button', { name: 'Đặt lại', exact: true }).click();
  await expect(row.getByTestId('new-pin')).toHaveText(/^\d{4}$/);
  // Giáo viên không có nút đổi tên / xóa học sinh (chỉ quản trị trường).
  await expect(row.getByRole('button', { name: 'Xóa' })).toHaveCount(0);
});

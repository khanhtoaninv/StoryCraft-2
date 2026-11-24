// Mốc 11 đợt 4 (0.11.4), mốc 12 đợt 6 (0.12.6): học sinh vào buổi. Giáo viên mở buổi một chạm → mã buổi 6 số
// + QR trên màn giáo viên; học sinh vào bằng mã buổi + tên + PIN dưới 30 giây (gõ theo tốc độ người); link
// QR của màn giáo viên mở danh sách buổi; QR thẻ (trường + học sinh) thay cho chọn tên; sai 5 lần bị khóa;
// buổi chưa bắt đầu / đã kết thúc thì mã không vào được; buổi kết thúc thì phiên học sinh hết.
import { cardLink, sessionLink } from '../src/core/rosterRules';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const NAMES = ['Lê Thu', 'Phạm Nam', 'Trần Ánh'];

/** Giáo viên mở buổi một chạm ở "Lớp của tôi"; trả mã buổi hiện trên màn. */
async function openLive(page: Page, email: string) {
  await loginPage(page, email);
  await page.goto('/#/lop');
  let clicks = 0;
  await page.getByRole('button', { name: 'Mở buổi' }).click();
  clicks++;
  await expect(page.getByTestId('live-badge')).toBeVisible();
  expect(clicks).toBe(1);
  const code = (await page.getByTestId('session-code').textContent())!.trim();
  expect(code).toMatch(/^\d{6}$/);
  return code;
}

test('giáo viên mở buổi 1 chạm (mã buổi + QR); học sinh vào bằng mã buổi + tên + PIN dưới 30 giây', async ({
  page,
  browser,
}) => {
  const s = await freshSchool(NAMES);
  const code = await openLive(page, s.teacher.email);
  await expect(page.getByTestId('session-qr')).toHaveAttribute(
    'data-link',
    sessionLink(new URL(page.url()).origin, code),
  );

  const ctx = await browser.newContext();
  const hs = await ctx.newPage();
  const t0 = Date.now();
  await hs.goto('/#/hoc');
  await hs.getByLabel('Mã buổi').pressSequentially(code, { delay: 150 });
  await hs.getByRole('button', { name: 'Tiếp' }).click();
  await hs.getByRole('button', { name: 'Phạm Nam' }).click();
  await hs.getByLabel('PIN').pressSequentially(s.students[1].pin, { delay: 200 });
  await hs.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(hs.getByTestId('learn-in')).toContainText('Phạm Nam');
  const ms = Date.now() - t0;
  expect(ms).toBeLessThan(30_000);
  test.info().annotations.push({ type: 'thời gian vào buổi', description: `${ms} ms` });

  // Buổi kết thúc thì phiên hết: về màn nhập mã, báo rõ; mã buổi cũ hết dùng.
  await page.getByRole('button', { name: 'Kết thúc buổi' }).click();
  await expect(hs.getByTestId('learn-msg')).toHaveText('Buổi đã kết thúc.', { timeout: 10_000 });
  await hs.getByLabel('Mã buổi').fill(code);
  await hs.getByRole('button', { name: 'Tiếp' }).click();
  await expect(hs.getByTestId('learn-msg')).toContainText(
    'Mã buổi không đúng, hoặc buổi đã kết thúc',
  );
  await ctx.close();
});

test('QR màn giáo viên mở danh sách buổi; link QR thẻ chọn sẵn tên; "Đổi người" về đầu', async ({
  page,
}) => {
  const s = await freshSchool(NAMES);
  const gv = await as(s.teacher.email);
  const code = (await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`)).joinCode as string;
  await gv.dispose();
  await page.goto(`/#/hoc?c=${code}`);
  await expect(page.getByTestId('learn-names')).toContainText('Trần Ánh');
  // Thẻ mở trước (camera điện thoại đọc QR thẻ): nhớ em đó, nhập mã buổi xong vào thẳng bước PIN.
  await page.goto(
    cardLink(new URL(page.url()).origin, s.sid, s.students[2].id).replace(/^.*#/, '/#'),
  );
  await page.reload();
  await expect(page.getByTestId('learn-msg')).toContainText('Đã đọc thẻ');
  await page.getByLabel('Mã buổi').fill(code);
  await page.getByRole('button', { name: 'Tiếp' }).click();
  await expect(page.getByTestId('learn-who')).toContainText('Trần Ánh');
  await page.getByLabel('PIN').fill(s.students[2].pin);
  await page.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(page.getByTestId('learn-in')).toContainText('Trần Ánh');
  // Tải lại trang vẫn trong buổi (cùng thẻ trình duyệt).
  await page.reload();
  await expect(page.getByTestId('learn-in')).toBeVisible();
  await page.getByRole('button', { name: 'Đổi người' }).click();
  await expect(page.getByLabel('Mã buổi')).toBeVisible();
});

test('sai PIN 5 lần thì khóa 1 phút; giáo viên đặt lại PIN thì vào được', async ({ page }) => {
  const s = await freshSchool(NAMES);
  const gv = await as(s.teacher.email);
  const code = (await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`)).joinCode as string;
  await page.goto(`/#/hoc?c=${code}`);
  await page.getByRole('button', { name: NAMES[0] }).click();
  const wrong = s.students[0].pin === '0000' ? '1111' : '0000';
  for (let i = 1; i <= 4; i++) {
    await page.getByLabel('PIN').fill(wrong);
    await page.getByRole('button', { name: 'Vào buổi' }).click();
    await expect(page.getByTestId('learn-msg')).toHaveText(`PIN chưa đúng. Còn ${5 - i} lần thử.`);
  }
  await page.getByLabel('PIN').fill(wrong);
  await page.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(page.getByTestId('learn-msg')).toHaveText('Sai 5 lần. Thử lại sau 1 phút.');
  await page.getByLabel('PIN').fill(s.students[0].pin);
  await page.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(page.getByTestId('learn-msg')).toHaveText('Sai 5 lần. Thử lại sau 1 phút.');
  const reset = await gv.post(`/schools/${s.sid}/students/${s.students[0].id}/pin`);
  await gv.dispose();
  await page.getByLabel('PIN').fill(reset.pin);
  await page.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(page.getByTestId('learn-in')).toBeVisible();
});

test('mã sai hoặc buổi đã kết thúc: báo rõ, không mở được gì', async ({ page }) => {
  await page.goto('/#/hoc');
  await page.getByLabel('Mã buổi').fill('000000');
  await page.getByRole('button', { name: 'Tiếp' }).click();
  await expect(page.getByTestId('learn-msg')).toHaveText(
    'Mã buổi không đúng, hoặc buổi đã kết thúc. Kiểm tra lại 6 số trên màn hình giáo viên.',
  );
  await expect(page.getByTestId('learn-names')).toHaveCount(0);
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

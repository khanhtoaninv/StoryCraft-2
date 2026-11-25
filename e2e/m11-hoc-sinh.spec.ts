// Mốc 11 đợt 4 (0.11.4), mốc 12 đợt 6 (0.12.6), bản 3.2 đợt 7 (0.12.28): học sinh vào buổi. Giáo viên bắt
// đầu buổi Live Course một chạm → mã buổi 6 số + QR trên màn giáo viên; học sinh vào bằng mã buổi + chọn tên +
// "Vào buổi" dưới 30 giây (không PIN, D11); link QR của màn giáo viên mở danh sách buổi; buổi trình chiếu
// không có mã; buổi đã kết thúc thì mã không vào được; buổi kết thúc thì phiên học sinh hết.
import { sessionLink } from '../src/core/rosterRules';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { endTeach, startTodayLive } from './m12Ux';

const NAMES = ['Lê Thu', 'Phạm Nam', 'Trần Ánh'];

/** Giáo viên bắt đầu buổi một bấm ở "Hôm nay"; trả mã buổi hiện trên màn dạy. */
async function openLive(page: Page, s: Awaited<ReturnType<typeof freshSchool>>) {
  await loginPage(page, s.teacher.email);
  const code = await startTodayLive(page, s);
  expect(code).toMatch(/^\d{6}$/);
  return code;
}

test('giáo viên mở buổi Live 1 chạm (mã buổi + QR); học sinh vào bằng mã buổi + tên dưới 30 giây', async ({
  page,
  browser,
}) => {
  const s = await freshSchool(NAMES);
  const code = await openLive(page, s);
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
  await hs.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(hs.getByTestId('learn-in')).toContainText('Phạm Nam');
  const ms = Date.now() - t0;
  expect(ms).toBeLessThan(30_000);
  test.info().annotations.push({ type: 'thời gian vào buổi', description: `${ms} ms` });

  // Buổi kết thúc thì phiên hết: về màn nhập mã, báo rõ; mã buổi cũ hết dùng.
  await endTeach(page);
  await expect(hs.getByTestId('learn-msg')).toHaveText('Buổi đã kết thúc.', { timeout: 10_000 });
  await hs.getByLabel('Mã buổi').fill(code);
  await hs.getByRole('button', { name: 'Tiếp' }).click();
  await expect(hs.getByTestId('learn-msg')).toContainText(
    'Mã buổi không đúng, hoặc buổi đã kết thúc',
  );
  await ctx.close();
});

test('QR màn giáo viên mở danh sách buổi; "Không phải em" về chọn tên; "Đổi người" về đầu', async ({
  page,
}) => {
  const s = await freshSchool(NAMES);
  const gv = await as(s.teacher.email);
  const code = (
    await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`, { liveMode: 'live_course' })
  ).joinCode as string;
  await gv.dispose();
  await page.goto(`/#/hoc?c=${code}`);
  await expect(page.getByTestId('learn-names')).toContainText('Trần Ánh');
  await page.getByRole('button', { name: 'Phạm Nam' }).click();
  await expect(page.getByTestId('learn-who')).toContainText('Phạm Nam');
  await page.getByRole('button', { name: 'Không phải em' }).click();
  await page.getByRole('button', { name: 'Trần Ánh' }).click();
  await page.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(page.getByTestId('learn-in')).toContainText('Trần Ánh');
  // Tải lại trang vẫn trong buổi (cùng thẻ trình duyệt).
  await page.reload();
  await expect(page.getByTestId('learn-in')).toBeVisible();
  await page.getByRole('button', { name: 'Đổi người' }).click();
  await expect(page.getByLabel('Mã buổi')).toBeVisible();
});

test('buổi trình chiếu (mặc định) không có mã vào buổi', async () => {
  const s = await freshSchool(NAMES);
  const gv = await as(s.teacher.email);
  const r = await gv.post(`/schools/${s.sid}/classes/${s.classId}/live`);
  expect(r.joinCode).toBeNull();
  await gv.post(`/schools/${s.sid}/classes/${s.classId}/live/end`);
  await gv.dispose();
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

test('lớp của tôi: không còn nút đặt lại PIN; giáo viên không xóa học sinh', async ({ page }) => {
  const s = await freshSchool(NAMES);
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await page.getByRole('tab', { name: 'Học sinh' }).click();
  const row = page.getByTestId('student-row').filter({ hasText: 'Lê Thu' });
  await expect(row).toBeVisible();
  await expect(row.getByRole('button', { name: 'Đặt lại PIN' })).toHaveCount(0);
  await expect(row.getByRole('button', { name: 'Xóa' })).toHaveCount(0);
});

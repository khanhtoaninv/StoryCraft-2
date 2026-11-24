// Mốc 12 đợt 6: vào buổi bằng mã buổi / QR màn giáo viên (K13, P6). Bắt đầu, kết thúc buổi mỗi việc một bấm;
// học sinh quét QR trên màn giáo viên → chọn tên → PIN; vào xong có điểm danh; học sinh trường khác không có
// tên trong buổi; mã của buổi đã kết thúc không vào được.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';

test('bắt đầu / kết thúc buổi 1 bấm; QR màn giáo viên → tên → PIN; có điểm danh; mã cũ hết', async ({
  page,
  browser,
}) => {
  const s = await freshSchool(['Đỗ Minh', 'Vũ Lan']);
  const other = await freshSchool(['Người Trường Khác']);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/lop');
  let clicks = 0;
  await page.getByRole('button', { name: 'Mở buổi' }).click();
  clicks++;
  await expect(page.getByTestId('session-code')).toHaveText(/^\d{6}$/);
  const code = (await page.getByTestId('session-code').textContent())!.trim();
  const link = (await page.getByTestId('session-qr').getAttribute('data-link'))!;
  expect(link).toContain(`#/hoc?c=${code}`);

  const ctx = await browser.newContext();
  const hs = await ctx.newPage();
  await hs.goto(link.replace(/^.*#/, '/#'));
  const names = hs.getByTestId('learn-names');
  await expect(names).toContainText('Vũ Lan');
  await expect(names).not.toContainText('Người Trường Khác');
  await hs.getByRole('button', { name: 'Vũ Lan' }).click();
  await hs.getByLabel('PIN').fill(s.students[1].pin);
  await hs.getByRole('button', { name: 'Vào buổi' }).click();
  await expect(hs.getByTestId('learn-in')).toContainText('Vũ Lan');
  // Học sinh trường khác (đúng PIN của em) không vào được.
  const cross = await hs.request.post('/api/v1/hoc/vao', {
    data: { code, student: other.students[0].id, pin: other.students[0].pin },
  });
  expect(cross.status()).toBe(404);

  const live = (await (
    await page.request.get(`/api/v1/schools/${s.sid}/classes/${s.classId}/sessions`)
  ).json()) as any[];
  const ses = live.find((x) => x.status === 'live');
  const att = (await (
    await page.request.get(`/api/v1/dev/attendance?school=${s.sid}&session=${ses.id}`)
  ).json()) as any[];
  expect(att.map((r) => [r.student_id, r.state])).toEqual([[s.students[1].id, 'present']]);

  await page.getByRole('button', { name: 'Kết thúc buổi' }).click();
  clicks++;
  expect(clicks).toBeLessThanOrEqual(2);
  await expect(page.getByTestId('live-badge')).toHaveCount(0);
  await expect(hs.getByTestId('learn-msg')).toHaveText('Buổi đã kết thúc.', { timeout: 10_000 });
  await hs.getByLabel('Mã buổi').fill(code);
  await hs.getByRole('button', { name: 'Tiếp' }).click();
  await expect(hs.getByTestId('learn-msg')).toContainText('buổi đã kết thúc');
  await ctx.close();
});

// S1c, S3 (phiên 47), bản 3.2: một lối dạy: Hôm nay → Bắt đầu buổi (Live Course) → màn dạy có mã, thanh
// buổi; học sinh vào bằng mã + chọn tên (số "đã vào" tăng), thấy tên bài, tự gửi link sản phẩm; Kết thúc → Sau buổi: em đã vào có mặt; giáo viên
// dán sản phẩm, khớp tên, hồ sơ em có link.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { sessionsOn, setLiveMode } from './m12Ux';

test('KB1c.2 + KB3.2 một lối dạy, học sinh vào và tự gửi sản phẩm', async ({ page, browser }) => {
  const s = await freshSchool(['Nguyễn An', 'Trần Bình']);
  const today = await sessionsOn(s, [0], '23:00');
  await setLiveMode(s, today[0].id);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await page.getByTestId('today-start').first().click();
  await expect(page.getByTestId('teach-shell')).toBeVisible();
  const code = (await page.getByTestId('session-code').textContent())!.trim();
  const kid = await (await browser.newContext()).newPage();
  await kid.goto(`/#/hoc?c=${code}`);
  await kid.getByRole('button', { name: 'Nguyễn An' }).click();
  await kid.getByRole('button', { name: /Vào/ }).last().click();
  await expect(kid.getByTestId('learn-in')).toBeVisible();
  await kid.getByTestId('learn-work-url').fill('https://padlet.com/an');
  await kid.getByRole('button', { name: 'Gửi sản phẩm' }).click();
  await expect(kid.getByTestId('learn-work-msg')).toContainText('Đã gửi');
  await expect(page.getByTestId('bar-joined')).toContainText('Đã vào 1', { timeout: 12_000 });
  await page.getByTestId('bar-end').click();
  await page.getByRole('button', { name: 'Kết thúc buổi' }).click();
  await expect(page.getByTestId('session-after-page')).toBeVisible();
  await expect(page.locator('[data-testid="after-row"][data-state="present"]')).toHaveCount(1);
  await expect(page.getByTestId('work-row')).toContainText('padlet.com/an');
});

test('KB3.1 dán sản phẩm: khớp tên, sửa tay dòng chưa khớp, hồ sơ em có link', async ({ page }) => {
  const s = await freshSchool(['Nguyễn An', 'Trần Bình']);
  const list = await sessionsOn(s, [-1]);
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  await page.getByTestId('panel-late').click();
  await page.getByRole('button', { name: 'Ghi sổ buổi này' }).last().click();
  await page
    .getByTestId('works-paste')
    .fill('An - https://canva.com/a\nBé Bi: https://drive.google.com/b');
  await page.getByTestId('works-preview').click();
  await expect(page.locator('[data-matched="0"]')).toHaveCount(1);
  await page.locator('[data-matched="0"] select').selectOption({ label: 'Trần Bình' });
  await page.getByTestId('works-save').click();
  await expect(page.getByTestId('work-row')).toHaveCount(2);
  await page.goto(`/#/truong/${s.sid}/hs/${s.students[0].id}`);
  await page.getByRole('tab', { name: 'Học tập' }).click();
  await expect(page.getByTestId('student-works')).toContainText('canva.com/a');
});

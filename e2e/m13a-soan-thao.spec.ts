// Mốc 13a, 0.13.5 (bản phác `docs/ban-phac/mo-13a/soan-thao-toan-khung-anh.html`): hai ô soạn của tab Thông tin có
// nút toàn khung ở cuối thanh, gõ `@` chèn thẻ học sinh, giáo viên, ngày (bấm thẻ ngày để đổi).
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

test.use({ viewport: { width: 1440, height: 900 } });

test('Thông tin buổi: nút toàn khung và thẻ @ học sinh, ngày ở cả hai ô', async ({ page }) => {
  const s = await freshSchool(['An Nhiên']);
  const list = (await sessionsOn(s, [2])) as any[];
  await loginPage(page, s.teacher.email);
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}?buoi=${list[0].id}`);
  const content = page.getByTestId('content-editor');
  const plan = page.getByTestId('plan');
  await expect(content).toBeVisible();

  // Nút toàn khung nằm cuối thanh công cụ; bấm thì ô phủ kín khung, Esc thu về.
  for (const scope of [content, plan]) {
    const full = scope.getByTestId('rich-full');
    await expect(full).toBeVisible();
    await full.click();
    await expect(scope.locator('.rich--full')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(scope.locator('.rich--full')).toHaveCount(0);
    await expect(page.getByTestId('tab-info')).toBeVisible();
  }

  // Gõ @ ở Nội dung buổi học: menu có Ngày; chọn thì ra thẻ ngày hôm nay, bấm thẻ mở ô chọn ngày.
  const box = page.getByTestId('sb-content-note');
  await box.click();
  await page.keyboard.type('Hôm nay @date');
  await page.getByTestId('at-date').click();
  const chip = box.locator('.mention--d');
  await expect(chip).toHaveCount(1);
  await expect(chip).toHaveText(/^\d{2}\/\d{2}\/\d{4}$/);
  await chip.click();
  await page.getByTestId('rich-date-input').fill('2026-12-25');
  await expect(chip).toHaveText('25/12/2026');

  // Lesson Plan: gõ @ rồi tên học sinh thì ra thẻ có avatar, không còn dấu @.
  const pbox = page.getByTestId('plan-box');
  await pbox.click();
  await page.keyboard.type('@An');
  await page.getByTestId('at-student').first().click();
  const sc = pbox.locator('.mention[data-student]');
  await expect(sc).toHaveCount(1);
  await expect(sc).toHaveText('An Nhiên');
  await expect(sc).toHaveAttribute('data-initials', /\S/);
});

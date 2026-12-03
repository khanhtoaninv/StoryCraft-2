// 0.12.32 (sửa UI mốc 12 đợt 1): màn đang dạy. Trình dạy nhúng trong màn buổi, không che khung mã và thanh
// buổi; mở bài từ Kho bài vẫn phủ toàn màn.
import { expect, test } from './fixtures';
import { freshSchool, loginPage } from './m11Kit';
import { sessionsOn, setLiveMode, startFromSchedule } from './m12Ux';
import { expectOnTop, lessonInSession } from './m12UiKit';

test('màn buổi đang chiếu bài: thấy mã và QR, bấm được thanh buổi, thoát toàn màn vẫn dùng được', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 820 });
  const s = await freshSchool(['Nguyễn An']);
  const list = await sessionsOn(s, [0]);
  await setLiveMode(s, list[0].id);
  await lessonInSession(s, list[0].id, 'Bài một');
  await lessonInSession(s, list[0].id, 'Bài hai');
  await loginPage(page, s.teacher.email);
  await page.goto('/#/hom-nay');
  await startFromSchedule(page);
  await expect(page.getByTestId('player')).toBeVisible();

  await expectOnTop(page.getByTestId('session-code'));
  await expectOnTop(page.getByTestId('session-qr'));
  const player = (await page.getByTestId('player').boundingBox())!;
  const bar = (await page.getByTestId('teach-bar').boundingBox())!;
  expect(player.y + player.height).toBeLessThanOrEqual(bar.y + 1);

  await page.getByTestId('code-toggle').click();
  await expect(page.getByTestId('session-qr')).toHaveCount(0);
  await expect(page.getByTestId('session-code')).toBeVisible();

  const items = page.getByTestId('bar-item');
  await items.nth(1).click();
  await expect(items.nth(1)).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Thu gọn' }).click();
  await expect(items).toHaveCount(0);
  await page.getByRole('button', { name: /toàn màn hình/i }).click();
  await expectOnTop(page.getByTestId('bar-exit'));
  await page.getByTestId('bar-exit').click();
  // Thoát về Trang buổi; buổi vẫn đang dạy (nút "Giảng bài" để vào lại).
  await expect(page.getByTestId('panel-start')).toBeVisible();
});

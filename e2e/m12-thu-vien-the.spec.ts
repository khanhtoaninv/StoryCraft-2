// S0 KB0.1, S1b (phiên 47): Thư viện dạng thẻ; bài của người khác chỉ có Xem / Nhân bản; "Dùng cho buổi…".
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

test('KB0.1 bài của người khác: Xem, Nhân bản về Của tôi (không có Mở)', async ({ page }) => {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  const lib = (await gv.get('/lib/library')) as any[];
  await gv.dispose();
  const other = lib.find((x) => x.kind === 'course' && x.ownerId !== s.teacher.id);
  test.skip(!other, 'thư viện chưa có bài của người khác');
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho');
  const card = page.locator(`[data-testid="kho-item"][data-id="${other.id}"]`);
  await expect(card.getByRole('button', { name: 'Xem' })).toBeVisible();
  await expect(card.getByRole('link', { name: 'Mở' })).toHaveCount(0);
  await card.getByTestId('more').click();
  await card.getByTestId('kho-clone').click();
  await expect(page).toHaveURL(/#\/c\//);
});

test('KB1b.2 Dùng cho buổi…: chọn buổi → mục hiện ở thẻ buổi', async ({ page }) => {
  const s = await freshSchool();
  await sessionsOn(s, [2]);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho');
  const first = page.getByTestId('kho-item').first();
  test.skip(!(await first.count()), 'thư viện trống');
  const title = (await first.locator('.kho-card__title').textContent()) ?? '';
  await first.getByTestId('kho-use').click();
  await page.getByTestId('use-session').first().getByRole('button').click();
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await expect(page.getByTestId('session-items').first()).toContainText(title.trim());
});

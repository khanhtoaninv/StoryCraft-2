// S0 KB0.1, S1b (phiên 47): Thư viện dạng thẻ; bài của người khác chỉ có Xem / Nhân bản; "Dùng cho buổi…".
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { sessionsOn } from './m12Ux';

const SAMPLE = JSON.parse(readFileSync('docs/vi-du/course-mau.json', 'utf8'));

test('KB0.1 bài của người khác: Xem, Nhân bản về Của tôi (không có Mở)', async ({ page }) => {
  // Bài đang chia sẻ của giáo viên khác, không thuộc Hệ thống.
  const owner = await freshSchool();
  const s = await freshSchool();
  const id = `c_kb_${Math.random().toString(36).slice(2, 8)}`;
  const gv = await as(owner.teacher.email);
  await gv.put(`/lib/courses/${id}`, {
    client: 'e2e',
    course: { ...SAMPLE, id, title: `Chia sẻ ${id}`, status: 'draft', doneAt: null },
  });
  await gv.post(`/lib/items/${id}/share`, { shared: true });
  await gv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho');
  await page.getByTestId('lib-search').fill(id);
  const card = page.locator(`[data-testid="kho-item"][data-id="${id}"]`);
  await expect(card.getByTestId('kho-view')).toBeVisible();
  await expect(card.getByRole('link', { name: 'Mở' })).toHaveCount(0);
  await card.getByTestId('more').click();
  await page.getByTestId('lib-act-clone').click();
  await expect(page).toHaveURL(/#\/c\//);
});

test('KB1b.2 Dùng cho buổi…: chọn buổi → mục hiện ở thẻ buổi', async ({ page }) => {
  const s = await freshSchool();
  await sessionsOn(s, [2]);
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho');
  const first = page.getByTestId('kho-item').first();
  await first.waitFor();
  const title = (await first.locator('.lib-card__title').textContent()) ?? '';
  await first.getByTestId('kho-use').click();
  await page.getByTestId('use-session').first().getByRole('button').click();
  await page.goto(`/#/truong/${s.sid}/lop/${s.classId}`);
  await expect(page.getByTestId('session-items').first()).toContainText(title.trim());
});

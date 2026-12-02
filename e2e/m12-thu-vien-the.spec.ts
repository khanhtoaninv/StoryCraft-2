// S0 KB0.1, S1b (phiên 47): Thư viện dạng thẻ; bài của người khác chỉ có Xem / Nhân bản; "Dùng cho buổi…".
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { readFileSync } from 'node:fs';
import { expect, test } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';
import { approvedLesson } from './m12UiKit';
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
  // Bài Bài app: bấm thẻ vào màn xem chung; nhân bản ở menu ⋯ của màn đó (không có Mở).
  await card.getByTestId('kho-open').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Mở', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /Thao tác khác/ }).click();
  await page.getByTestId('kho-clone').click();
  // Nhân bản phải qua hộp xác nhận.
  await page.getByRole('alertdialog').getByRole('button', { name: 'Nhân bản', exact: true }).click();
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
  // Lịch tuần: buổi nằm ở tuần này hoặc tuần sau; bấm ô có buổi thì gắn và mở thẳng Bài giảng của buổi.
  await expect(page.getByTestId('wk-grid')).toBeVisible();
  const cells = page.getByTestId('wk-session');
  if ((await cells.count()) === 0) await page.getByTestId('wk-next').click();
  await cells.first().click();
  await expect(page).toHaveURL(/buoi=.*&tab=bai-giang/);
  await expect(page.getByTestId('session-items').first()).toContainText(title.trim());
});

test('bài app Hệ thống: giáo viên "Nhân bản về Của tôi", bản gốc không đổi', async ({ page }) => {
  const owner = await freshSchool();
  const s = await freshSchool();
  const title = `Hệ thống ${Math.random().toString(36).slice(2, 8)}`;
  const source = await approvedLesson(owner.teacher.email, title);
  const hv = await as('hocvu@thu.local');
  const copy = (await hv.post(`/lib/items/${source}/system-copy`, {})) as any;
  await hv.post(`/lib/items/${copy.id}/share`, { shared: true });
  await hv.dispose();
  await loginPage(page, s.teacher.email);
  await page.goto('/#/kho');
  await page.getByTestId('lib-search').fill(title);
  const card = page.locator(`[data-testid="kho-item"][data-id="${copy.id}"]`);
  // Thư viện chung: không còn ⋯; nút icon Nhân bản (bám lề phải), người khác không có nút Sửa.
  await expect(card.getByTestId('more')).toHaveCount(0);
  await expect(card.getByTestId('lib-act-edit')).toHaveCount(0);
  await expect(card.getByTestId('lib-act-clone')).toHaveAttribute('title', 'Nhân bản về Của tôi');
  await card.getByTestId('lib-act-clone').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Nhân bản', exact: true }).click();
  await expect(page).toHaveURL(/#\/c\//);
  await expect(page).not.toHaveURL(new RegExp(copy.id));
});

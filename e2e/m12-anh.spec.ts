// Ảnh tương tác (SPEC §11.7 "Ảnh tương tác", §11.8): màn sửa (đặt icon, tự lưu, hoàn tác, áp dụng, nhiều ảnh), khung
// dạy (icon đứng yên khi phóng, khung nổi, quiz, Esc), không gọi dịch vụ ngoài trước khi bấm. Bản đồ dùng nguồn giả.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { createHash } from 'node:crypto';
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const DATA = {
  v: 1,
  qtype: 'one',
  pins: [
    { id: 'i', kind: 'info', x: 30, y: 40, name: 'Duck', info: { title: 'A duck', content: 'Hi' } },
    { id: 'q', kind: 'quiz', x: 70, y: 40, name: 'Quiz' },
    { id: 'm', kind: 'map', x: 50, y: 70, name: 'Map', map: { view: null } },
  ],
  quiz: [{ id: 'q1', pin: 'q', q: 'What?', options: ['Duck', 'Cat', 'Dog', 'Cow'], answer: 0 }],
};

async function setup(page: Page) {
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  await loginPage(page, s.teacher.email);
  const hash = createHash('sha256').update(PNG).digest('hex');
  const up = await page.request.put(`/api/v1/lib/blobs/${hash}`, {
    headers: { 'content-type': 'application/octet-stream' },
    data: PNG,
  });
  expect(up.status()).toBe(200);
  const item = (await gv.post('/lib/items', {
    kind: 'image',
    title: 'Ảnh kiểm',
    file: { hash, size: PNG.length, name: 'a.png', mime: 'image/png' },
  })) as any;
  const saved = await page.request.put(`/api/v1/lib/items/${item.id}/interactive`, {
    data: { data: DATA },
  });
  expect(saved.status()).toBe(200);
  return { gv, id: item.id as string };
}
/** Chỗ và cỡ của icon trên màn. */
async function spot(page: Page, pin: string) {
  const p = (await page.locator(`[data-pin="${pin}"]`).first().boundingBox())!;
  return { x: p.x + p.width / 2, y: p.y + p.height / 2, size: p.width };
}

test('khung dạy: icon đứng yên khi phóng ảnh; không gọi ra ngoài trước khi bấm', async ({
  page,
}) => {
  const outside: string[] = [];
  page.on('request', (r) => {
    if (/openfreemap|openai|youtube/.test(r.url())) outside.push(r.url());
  });
  const { gv, id } = await setup(page);
  await page.goto(`/#/im/${id}`);
  await expect(page.getByTestId('pin')).toHaveCount(3);
  const start = await spot(page, 'i');
  const stage = page.getByTestId('pin-stage');
  await expect(page.getByTestId('frame-fit')).toBeDisabled();
  const area = (await stage.boundingBox())!;
  await page.mouse.move(area.x + area.width * 0.3, area.y + area.height * 0.4);
  for (let k = 0; k < 3; k++) await page.mouse.wheel(0, -100);
  await expect(stage).not.toHaveAttribute('data-zoom', '100');
  const zoomed = await spot(page, 'i');
  expect(zoomed.x).toBeCloseTo(start.x, 0);
  expect(zoomed.y).toBeCloseTo(start.y, 0);
  expect(zoomed.size).toBeCloseTo(start.size, 0);
  await page.getByTestId('frame-fit').click();
  await expect(stage).toHaveAttribute('data-zoom', '100');
  await expect(page.locator('[data-pin][data-done]')).toHaveCount(0);
  expect(outside).toEqual([]);
  await gv.dispose();
});

test('khung nổi: đã xem, quiz chấm, Esc, tiêu điểm về icon, bàn phím', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/im/${id}`);
  await page.locator('[data-pin="i"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('pin-popup')).toContainText('A duck');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('pin-popup')).toHaveCount(0);
  await expect(page.locator('[data-pin="i"]')).toBeFocused();
  await page.locator('[data-pin="m"]').click();
  await expect(page.getByTestId('pin-popup')).toContainText('Icon chưa chọn vị trí.');
  await page.getByTestId('pin-popup-close').click();
  await page.locator('[data-pin="q"]').click();
  const pop = page.getByTestId('cue-popup');
  await expect(pop.getByTestId('quiz-qtag')).toHaveText('Q1');
  await pop.getByText('Duck', { exact: true }).click();
  await pop.getByRole('button', { name: /Submit/ }).click();
  await page.getByTestId('cue-popup-close').click();
  await expect(page.locator('[data-pin][data-done]')).toHaveCount(3);
  await page.getByTestId('frame-retry').click();
  await expect(page.locator('[data-pin][data-done]')).toHaveCount(0);
  await gv.dispose();
});

test('màn sửa: đặt icon, tự lưu, hoàn tác, xem thử, xóa phải hỏi, "Thoát" áp dụng', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/sua`);
  await expect(page.getByTestId('image-pin-row')).toHaveCount(1);
  await page.getByTestId('image-add-info').click();
  const box = (await page.getByTestId('pin-stage').boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.6);
  await expect(page.getByTestId('image-pin-row')).toHaveCount(2);
  await page.getByTestId('image-title').fill('Ghế');
  await expect(page.getByTestId('pin-popup')).toContainText('Ghế');
  await expect(page.getByTestId('edit-state')).toContainText('Thoát để áp dụng');
  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('teach-shell').getByTestId('pin')).toHaveCount(4);
  if ((await page.getByTestId('teach-ear').getAttribute('aria-expanded')) !== 'true')
    await page.getByTestId('teach-ear').click();
  await page.getByTestId('bar-exit').click();
  await page.getByTestId('image-pin-remove').last().click();
  await expect(page.getByRole('alertdialog')).toContainText('Hoàn tác được');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click();
  await expect(page.getByTestId('image-pin-row')).toHaveCount(1);
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('image-pin-row')).toHaveCount(2);
  await page.getByTestId('edit-exit').click();
  await expect(page.getByTestId('resource-detail')).toBeVisible();
  const saved = (await gv.get(`/lib/items/${id}/interactive`)) as any;
  expect(saved.data.v).toBe(2);
  expect(saved.data.images[0].pins).toHaveLength(4);
  await gv.dispose();
});

test('nhiều ảnh: thẻ ảnh trống chặn áp dụng; câu hỏi mỗi icon một câu', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/sua`);
  await page.getByTestId('image-add').click();
  await expect(page.getByTestId('image-tab')).toHaveCount(2);
  await page.getByTestId('edit-exit').click();
  await expect(page.getByRole('alertdialog')).toContainText('Ảnh 2 chưa có tệp ảnh');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Ở lại sửa' }).click();
  await page.getByTestId('image-remove').click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Gỡ ảnh' }).click();
  await expect(page.getByTestId('image-tab')).toHaveCount(1);
  await page.getByRole('tab', { name: 'Quiz' }).click();
  await expect(page.getByTestId('image-question')).toHaveCount(1);
  await page.getByTestId('image-add-quiz').click();
  const box = (await page.getByTestId('pin-stage').boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.8, box.y + box.height * 0.7);
  await expect(page.getByTestId('image-question')).toHaveCount(2);
  await expect(page.getByTestId('image-question').last()).toContainText('Chưa đủ');
  await gv.dispose();
});

test('bản đồ: nguồn không tải được thì báo rõ', async ({ page }) => {
  await page.route('**/tiles.openfreemap.org/**', (r) => r.abort());
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/sua`);
  await page.getByRole('tab', { name: 'Map' }).click();
  await expect(page.getByTestId('map-picker').getByTestId('map-note')).toContainText(
    /Không tải được bản đồ|cần WebGL/,
  );
  await expect(page.getByTestId('map-use')).toBeDisabled();
  await expect(page.getByTestId('map-country')).toHaveCount(0);
  await gv.dispose();
});

// Ảnh tương tác (SPEC §11.7 "Ảnh tương tác"): màn sửa (đặt, kéo, hoàn tác, lưu, xóa), khung dạy (icon đúng chỗ,
// cỡ không đổi khi phóng, khung nổi, quiz, Esc), không gọi dịch vụ ngoài trước khi bấm. Bản đồ dùng nguồn giả.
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
/** Tâm icon theo % của ảnh đang vẽ. */
async function spot(page: Page, pin: string) {
  const p = (await page.locator(`[data-pin="${pin}"]`).boundingBox())!;
  const i = (await page.getByTestId('pin-image').boundingBox())!;
  return {
    x: ((p.x + p.width / 2 - i.x) / i.width) * 100,
    y: ((p.y + p.height / 2 - i.y) / i.height) * 100,
    size: p.width,
  };
}

test('khung dạy: icon đúng chỗ, giữ cỡ khi phóng; không gọi ra ngoài trước khi bấm', async ({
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
  expect(start.x).toBeCloseTo(30, 0);
  expect(start.y).toBeCloseTo(40, 0);
  // Khung dạy không có hàng chân: phóng bằng cuộn chuột, về 100 % bằng menu.
  await expect(page.getByTestId('image-zoom-in')).toHaveCount(0);
  const stage = page.getByTestId('pin-stage');
  const area = (await stage.boundingBox())!;
  await page.mouse.move(area.x + area.width * 0.3, area.y + area.height * 0.4);
  for (let k = 0; k < 3; k++) await page.mouse.wheel(0, -100);
  await expect(stage).not.toHaveAttribute('data-zoom', '100');
  const zoomed = await spot(page, 'i');
  expect(zoomed.x).toBeCloseTo(30, 0);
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
  await pop.getByText('Duck', { exact: true }).click();
  await pop.getByRole('button', { name: /Submit/ }).click();
  await page.getByTestId('cue-popup-close').click();
  await expect(page.locator('[data-pin][data-done]')).toHaveCount(3);
  await page.getByTestId('frame-retry').click();
  await expect(page.locator('[data-pin][data-done]')).toHaveCount(0);
  await gv.dispose();
});

test('màn sửa: đặt, kéo, hoàn tác, xem khi dạy theo bản đang sửa, lưu, xóa phải hỏi', async ({
  page,
}) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/sua`);
  await expect(page.getByTestId('image-pin-row')).toHaveCount(3);
  await page.getByTestId('image-add-info').click();
  const box = (await page.getByTestId('pin-image').boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.2, box.y + box.height * 0.8);
  await expect(page.getByTestId('image-pin-row')).toHaveCount(4);
  await page.getByTestId('image-title').fill('Ghế');
  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('player').getByTestId('pin')).toHaveCount(4);
  await page.keyboard.press('Escape');
  await page.getByTestId('edit-save').click();
  await expect(page.getByTestId('edit-save')).toBeDisabled();
  await page.getByTestId('image-pin-row').nth(1).click();
  await page.getByTestId('image-pin-remove').click();
  await expect(page.getByRole('alertdialog')).toContainText('1 câu hỏi');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa icon' }).click();
  await expect(page.getByTestId('image-pin-row')).toHaveCount(3);
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('image-pin-row')).toHaveCount(4);
  await gv.dispose();
});

test('bản đồ: nguồn không tải được thì báo rõ', async ({ page }) => {
  await page.route('**/tiles.openfreemap.org/**', (r) => r.abort());
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/sua`);
  await page.getByTestId('image-pin-row').nth(2).click();
  await page.getByTestId('image-place').click();
  await expect(page.getByTestId('map-picker').getByTestId('map-note')).toContainText(
    /Không tải được bản đồ|cần WebGL/,
  );
  await expect(page.getByTestId('map-use')).toBeDisabled();
  await expect(page.getByTestId('map-country')).toHaveValue('VN');
  await expect(page.getByTestId('map-show')).toBeDisabled();
  await gv.dispose();
});

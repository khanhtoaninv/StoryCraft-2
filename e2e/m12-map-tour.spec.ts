// Map tour (SPEC §11.7): màn sửa (thêm điểm, đổi thứ tự, xóa có hỏi, hoàn tác, xem khi dạy, lưu), khung dạy (bay tới
// điểm, thẻ, quiz, đếm, Page Up / Down, Esc). Nguồn bản đồ giả (nền trơn), không dùng mạng.
/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu JSON trả về */
import { expect, test, type Page } from './fixtures';
import { as, freshSchool, loginPage } from './m11Kit';

const STYLE = {
  version: 8,
  sources: {},
  layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#dfe6e8' } }],
};
const view = { lat: 21.028, lng: 105.836, zoom: 17, bearing: 0, pitch: 45 };
const stop = (id: string, name: string, dx: number) => ({
  id,
  name,
  pin: { lat: 21.028, lng: 105.836 + dx },
  view: { ...view, lng: 105.836 + dx },
});
const DATA = {
  v: 1,
  qtype: 'one',
  stops: [
    { ...stop('a', 'Cổng', 0), info: { title: 'Cổng chính', content: 'Chào' } },
    stop('b', 'Gác', 0.001),
  ],
  quiz: [{ id: 'q1', stop: 'b', q: 'Gì?', options: ['Gác', 'Hồ', 'Bia', 'Đền'], answer: 0 }],
};

async function setup(page: Page) {
  await page.route('**/tiles.openfreemap.org/**', (r) =>
    r.request().url().includes('/styles/')
      ? r.fulfill({ contentType: 'application/json', body: JSON.stringify(STYLE) })
      : r.abort(),
  );
  const s = await freshSchool();
  const gv = await as(s.teacher.email);
  await loginPage(page, s.teacher.email);
  const item = (await gv.post('/lib/items', { kind: 'maptour', title: 'Tour kiểm' })) as any;
  const saved = await page.request.put(`/api/v1/lib/items/${item.id}/interactive`, {
    data: { data: DATA },
  });
  expect(saved.status()).toBe(200);
  return { gv, id: item.id as string };
}
const ready = (page: Page) =>
  expect(page.getByTestId('tour-map')).toHaveAttribute('data-ready', '1');

test('khung dạy: bay tới điểm, thẻ, quiz trong thẻ, đếm, phím', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/mt/${id}`);
  await ready(page);
  await expect(page.getByTestId('tour-pin')).toHaveCount(2);
  await expect(page.getByTestId('frame-count')).toHaveText('2 điểm');
  await page.keyboard.press('PageDown');
  await expect(page.getByTestId('tour-card')).toContainText('Cổng chính');
  await expect(page.getByTestId('frame-subtitle')).toHaveText('Đã xem 1/2 · Quiz 0/1');
  await page.getByTestId('frame-next').click();
  await expect(page.getByTestId('tour-title')).toHaveText('2. Gác');
  await page.getByTestId('tour-opt').first().click();
  await page.getByTestId('tour-submit').click();
  await expect(page.getByTestId('tour-result')).toHaveText('Đúng');
  await expect(page.locator('.mt-pin[data-done]')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('tour-card')).toHaveCount(0);
  await expect(page.getByTestId('frame-count')).toHaveText('2 / 2');
  await page.getByTestId('frame-retry').click();
  await expect(page.locator('.mt-pin[data-done]')).toHaveCount(0);
  await gv.dispose();
});

test('màn sửa: thêm, sắp thứ tự, xóa phải hỏi, hoàn tác, xem khi dạy, lưu', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.goto(`/#/thu-vien/${id}/sua`);
  await ready(page);
  await expect(page.getByTestId('tedit-stop')).toHaveCount(2);
  // Khung bản đồ giữ tỉ lệ 16:10.
  const box = (await page.getByTestId('tedit-canvas').boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(1.6, 1);
  await page.getByTestId('tedit-add').click();
  await expect(page.getByTestId('tedit-stop')).toHaveCount(3);
  await page.getByTestId('tedit-name').fill('Giếng');
  await page.getByRole('button', { name: 'Đưa điểm 3 lên' }).click();
  await expect(page.getByTestId('tedit-stop').nth(1)).toContainText('Giếng');
  await page.getByTestId('edit-teach').click();
  await expect(page.getByTestId('player').getByTestId('tour-pin')).toHaveCount(3);
  if ((await page.getByTestId('teach-ear').getAttribute('aria-expanded')) !== 'true')
    await page.getByTestId('teach-ear').click();
  await page.getByTestId('bar-exit').click();
  await page.getByTestId('edit-save').click();
  await expect(page.getByTestId('edit-state')).toHaveText('Đã lưu');
  await page.getByTestId('tedit-stop').nth(2).getByRole('button', { name: /Gác/ }).click();
  await page.getByTestId('tedit-remove').click();
  await expect(page.getByRole('alertdialog')).toContainText('1 câu quiz');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa điểm' }).click();
  await expect(page.getByTestId('tedit-stop')).toHaveCount(2);
  await page.getByTestId('edit-undo').click();
  await expect(page.getByTestId('tedit-stop')).toHaveCount(3);
  await gv.dispose();
});

test('nguồn bản đồ không tải được thì báo rõ', async ({ page }) => {
  const { gv, id } = await setup(page);
  await page.unroute('**/tiles.openfreemap.org/**');
  await page.route('**/tiles.openfreemap.org/**', (r) => r.abort());
  await page.goto(`/#/mt/${id}`);
  await expect(page.getByTestId('map-note')).toContainText(/Không tải được bản đồ|cần WebGL/);
  await gv.dispose();
});

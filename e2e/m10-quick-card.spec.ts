// Mốc 10 · 0.10.26: Quick menu của phần trong card (Khung hình, Nút Audio, Text) giống khối độc lập, Text không có
// cỡ chữ; nút ô số đặc / viền có icon khối đặc / rỗng chữ T.
import { expect, test, type Page } from './fixtures';
import { canvas, createCourse, editCourse, tool } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const qm = (page: Page) => page.getByTestId('quick-menu');
const library = (page: Page) => page.getByTestId('template-library');
const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('phần Ảnh của Content Card: Đổi ảnh, Tỉ lệ, Chỉnh khung ảnh như khối Hình', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await library(page).locator('button.cl-item[data-preset="media-vertical"]').click();
  await editCourse(
    page,
    `d.library.i_a = { name: 'a.png', type: 'image', src: 'data:image/png;base64,${PNG}' };
     for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'contentCard') o.card.media = { ...(o.card.media || {}), img: 'asset:i_a' };`,
  );
  await canvas(page).locator('.lc [data-part="img"]').first().click();
  await expect(qm(page)).toHaveAttribute('data-ctx', 'card-part');
  await expect(qm(page).getByRole('button', { name: 'Đổi ảnh…', exact: true })).toBeVisible();
  await expect(qm(page).getByRole('button', { name: 'Tỉ lệ', exact: true })).toBeVisible();
});

test('phần Text trong card: có Sửa chữ, không có nút cỡ chữ', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await library(page).locator('button.cl-item[data-preset="media-vertical"]').click();
  await canvas(page).locator('.lc [data-part="title"]').first().click();
  await expect(qm(page)).toHaveAttribute('data-ctx', 'card-part');
  await expect(qm(page).getByRole('button', { name: 'Sửa chữ', exact: true })).toBeVisible();
  await expect(qm(page).getByRole('button', { name: /Cỡ|Vai trò chữ|A\+|A−/ })).toHaveCount(0);
});

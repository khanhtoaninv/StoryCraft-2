// Đợt 0.6.20 (kiểm tay lần 4): L1 thanh trên không tràn ở cửa sổ hẹp (SPEC §8.1),
// L2 Ctrl X / V Content Card khi bảng tạm hệ điều hành còn ảnh cũ (SPEC §8.6).
import { expect, test, type Page } from './fixtures';
import { canvas, clickObject, createCourse, objs, tool } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

async function insertCard(page: Page) {
  await tool(page, 'Content Card').click();
  const lib = page.getByTestId('template-library');
  await lib.getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await lib.locator('button.cl-item[data-preset="media-vertical"]').click();
  await expect(lib).toHaveCount(0);
}

// Bảng tạm của Chromium thuộc cả trình duyệt của worker, nên ảnh ca L2 để lại sẽ còn cho các ca sau cùng
// worker (không cấp quyền ghi bảng tạm nên Ctrl C không ghi đè được dấu): Ctrl V ở ca đó chèn nhầm "Ảnh".
// Dọn bảng tạm sau mỗi ca (ca nào không cấp quyền thì bỏ qua).
test.afterEach(async ({ page }) => {
  await page
    .evaluate(() => navigator.clipboard.writeText('').catch(() => undefined))
    .catch(() => undefined);
});

for (const width of [1024, 1100, 1280]) {
  test(`L1: cửa sổ ${width} px: nút menu course và Hoàn thành nằm trong màn hình, thanh trên không tràn`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 700 });
    await createCourse(page, 'Một course có tên rất dài để thử thanh trên khi cửa sổ hẹp');
    const more = page.getByRole('button', { name: 'Menu course' });
    const box = await more.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    const done = await page.getByRole('button', { name: 'Hoàn thành' }).boundingBox();
    expect(done!.x + done!.width).toBeLessThanOrEqual(width);
    const bar = page.getByTestId('topbar');
    expect(await bar.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    // Nút ⋯ có nền xám (nút phụ) thấy rõ; mở được menu có nhóm Giảm chuyển động.
    await expect(more).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await more.click();
    await expect(page.getByRole('menuitem', { name: /Giảm chuyển động: luôn giảm/ })).toBeVisible();
  });
}

test('L2: bảng tạm hệ điều hành còn ảnh cũ: Ctrl X rồi Ctrl V vẫn dán nguyên Content Card', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1600, height: 900 });
  await createCourse(page);
  await insertCard(page);
  const card = (await objs(page)).find((o) => o.type === 'contentCard');
  expect(card).toBeTruthy();

  // Bảng tạm của hệ điều hành đang có một ảnh (ví dụ ảnh chụp màn hình chép trước đó).
  await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = c.height = 40;
    c.getContext('2d')!.fillRect(0, 0, 40, 40);
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  });

  await clickObject(page, card.name);
  await page.keyboard.press('Control+x');
  await expect.poll(async () => (await objs(page)).length).toBe(0);
  // Đưa chuột sang chỗ khác trên khung rồi Ctrl V.
  const f = await canvas(page).boundingBox();
  await page.mouse.move(f!.x + 40, f!.y + 40);
  await page.keyboard.press('Control+v');
  await expect
    .poll(async () => (await objs(page)).map((o: any) => o.type))
    .toEqual(['contentCard']);

  // Ảnh chép sau đó từ ngoài app thì Ctrl V vẫn chèn thành Hình.
  await page.evaluate(async () => {
    const c = document.createElement('canvas');
    c.width = c.height = 20;
    c.getContext('2d')!.fillRect(0, 0, 20, 20);
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), 'image/png'));
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
  });
  await page.mouse.click(f!.x + f!.width - 8, f!.y + f!.height - 8);
  await page.keyboard.press('Control+v');
  await expect
    .poll(async () => (await objs(page)).map((o: any) => o.type).sort())
    .toEqual(['contentCard', 'image']);
});

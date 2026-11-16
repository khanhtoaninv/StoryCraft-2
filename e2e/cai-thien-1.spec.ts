// Đợt cải thiện 1 (sau kiểm tay mốc 0–4): nút Theme, trạng thái nút định dạng chữ,
// thu gọn scene, thứ tự cây đối tượng, Hotspot dễ thấy, xóa course có hỏi.
import { expect, test } from '@playwright/test';
import {
  addObjects,
  clickObject,
  confirmIn,
  course,
  createCourse,
  dialog,
  objEl,
  objs,
  tool,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const box = (name: string, x: number, y: number, w = 100, h = 100) => ({ name, x, y, w, h });

test('L1: xóa course ở màn danh sách luôn hỏi; "Thôi" thì course còn nguyên', async ({ page }) => {
  await createCourse(page, 'Bài cần giữ');
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  const item = page.getByTestId('course-item');
  await expect(item).toHaveCount(1);
  await item.getByRole('button', { name: 'Xóa', exact: true }).click();
  await expect(dialog(page)).toContainText('Xóa course "Bài cần giữ"?');
  await dialog(page).getByRole('button', { name: 'Thôi' }).click();
  await expect(item).toHaveCount(1);
  await item.getByRole('button', { name: 'Xóa', exact: true }).click();
  await confirmIn(page, 'Xóa');
  await expect(item).toHaveCount(0);
});

test('L7: nút Theme ở thanh trên đổi theme của course; Ctrl Z quay về theme cũ', async ({
  page,
}) => {
  await createCourse(page);
  const btn = page.getByTestId('theme-btn');
  await expect(btn).toContainText('Theme: Mặc định');
  await btn.click();
  await page.getByRole('menuitem', { name: /Theme: Biển đêm/ }).click();
  expect((await course(page)).theme.id).toBe('ocean');
  await expect(btn).toContainText('Theme: Biển đêm');
  await page.keyboard.press('Control+z');
  expect((await course(page)).theme.id).not.toBe('ocean');
  await expect(btn).toContainText('Theme: Mặc định');
});

test('L4: nút Đậm / Nghiêng / Gạch chân hiện trạng thái của chữ đang bôi', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [{ ...box('T', 300, 300, 600, 120), type: 'text', text: 'Text' }]);
  await clickObject(page, 'T');
  await clickObject(page, 'T', { double: true });
  const bar = page.getByTestId('text-bar');
  const bold = bar.getByRole('button', { name: 'Đậm' });
  const italic = bar.getByRole('button', { name: 'Nghiêng' });
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.type('Hello world');
  await page.keyboard.down('Shift');
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.up('Shift');
  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(italic).toHaveAttribute('aria-pressed', 'false');
  // Đưa con trỏ về đầu dòng (chữ thường): nút tắt.
  await page.keyboard.press('Home');
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('End');
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await bold.click(); // tắt đậm cho phần gõ tiếp
  await expect(bold).toHaveAttribute('aria-pressed', 'false');
});

test('L2: scene đang chứa slide đang mở cũng thu gọn được', async ({ page }) => {
  await createCourse(page);
  const scene = page.getByTestId('scene').first();
  await expect(scene.getByTestId('slide-row')).toHaveCount(1);
  await scene.getByRole('button', { name: 'Thu gọn scene' }).click();
  await expect(scene.getByTestId('slide-row')).toHaveCount(0);
  await scene.getByRole('button', { name: 'Mở scene' }).click();
  await expect(scene.getByTestId('slide-row')).toHaveCount(1);
});

test('L3: cây đối tượng xếp trên cùng trước; kéo thả trong cây đổi đúng thứ tự vẽ', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [box('Dưới', 100, 100), box('Giữa', 150, 150), box('Trên', 200, 200)]);
  const rows = page.getByTestId('obj-row');
  await expect(rows).toHaveText(['Trên', 'Giữa', 'Dưới']);
  // Kéo "Dưới" thả lên hàng "Trên": nằm ngay phía trên "Trên" = trên cùng.
  await rows.nth(2).dragTo(rows.nth(0), { targetPosition: { x: 20, y: 3 } }); // nửa trên của hàng
  expect((await objs(page)).map((o) => o.name)).toEqual(['Giữa', 'Trên', 'Dưới']);
  await expect(rows).toHaveText(['Dưới', 'Trên', 'Giữa']);
  // Nút "Đưa xuống một bậc" trên thanh công cụ: hàng trong cây đi xuống một hàng.
  await rows.nth(0).click();
  await tool(page, 'Đưa xuống một bậc').click();
  await expect(rows).toHaveText(['Trên', 'Dưới', 'Giữa']);
});

test('D5: Hotspot có nền màu trong suốt khi soạn, vô hình khi dạy', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Hotspot').click();
  const el = await objEl(page, 'Hotspot');
  const bg = await el.evaluate((n) => getComputedStyle(n).backgroundColor);
  expect(bg).not.toBe('rgba(0, 0, 0, 0)');
  expect(bg).toMatch(/rgba|color\(|oklab|srgb/); // có độ trong suốt
  await page.getByTestId('preview-btn').click();
  const played = page.getByTestId('play-frame').locator('[data-type="hotspot"]');
  await expect(played).toHaveCount(1);
  expect(await played.evaluate((n) => getComputedStyle(n).backgroundColor)).toBe(
    'rgba(0, 0, 0, 0)',
  );
});

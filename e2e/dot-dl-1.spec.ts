// Đợt D–L 1 (docs/KE-HOACH-DOT-D-L.md, bản 0.7.14): thanh bên kéo đối tượng vào Block khác, Dán theo
// đích đang chọn, tay nắm chia hai nửa thanh bên, dấu đầu dòng của danh sách trong trình soạn.
import { expect, test, type Page } from '@playwright/test';
import { objs, openSample } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const row = (page: Page, id: string) => page.locator(`[data-oid-row="${id}"]`);
const byId = async (page: Page, id: string) => (await objs(page)).find((o) => o.id === id);
const kids = async (page: Page, parent: string) =>
  (await objs(page))
    .filter((o) => o.parent === parent && !o.free)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((o) => o.id);
/** Kéo hàng `from` thả lên hàng `to` tại tỉ lệ dọc `at` (0 = mép trên, 1 = mép dưới). */
async function dragRow(page: Page, from: string, to: string, at: number) {
  const box = (await row(page, to).boundingBox())!;
  await row(page, from).dragTo(row(page, to), {
    targetPosition: { x: box.width / 2, y: Math.max(1, Math.min(box.height - 1, box.height * at)) },
  });
  await page.waitForTimeout(100);
}
async function openWords(page: Page) {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  await expect(row(page, 'o_t2r0i')).toBeVisible();
}

test('1. Kéo đối tượng vào giữa hàng Block khác: đổi cha, nằm cuối; Ctrl Z trả lại một bước', async ({
  page,
}) => {
  await openWords(page);
  await dragRow(page, 'o_t2r0i', 'o_t2r1', 0.5);
  expect((await byId(page, 'o_t2r0i')).parent).toBe('o_t2r1');
  expect((await kids(page, 'o_t2r1')).at(-1)).toBe('o_t2r0i');
  await page.getByRole('button', { name: 'Hoàn tác (Ctrl Z)' }).click();
  expect((await byId(page, 'o_t2r0i')).parent).toBe('o_t2r0');
});

test('2. Kéo lên phần trên của một hàng thuộc Block khác: nằm ngay trước hàng đó, cùng cha', async ({
  page,
}) => {
  await openWords(page);
  await dragRow(page, 'o_t2r0i', 'o_t2r1i', 0.1);
  expect((await byId(page, 'o_t2r0i')).parent).toBe('o_t2r1');
  const list = await kids(page, 'o_t2r1');
  expect(list.indexOf('o_t2r0i')).toBe(list.indexOf('o_t2r1i') - 1);
});

test('3. Kéo Block vào chính con của nó: không đổi', async ({ page }) => {
  await openWords(page);
  const before = await objs(page);
  await dragRow(page, 'o_t2r0', 'o_t2r0c', 0.5);
  expect(await objs(page)).toEqual(before);
});

test('4. Chép, chọn Block đích, Ctrl V: bản sao vào Block đích; cắt + dán chuyển chỗ', async ({
  page,
}) => {
  await openWords(page);
  const n = (await objs(page)).length;
  await row(page, 'o_t2r0i').click();
  await page.keyboard.press('Control+c');
  await row(page, 'o_t2r2').click();
  await page.keyboard.press('Control+v');
  await page.waitForTimeout(150); // Ctrl V chờ sự kiện paste 30 ms
  const all = await objs(page);
  expect(all.length).toBe(n + 1);
  const copy = all.find((o) => o.name === 'Hình dog' && o.id !== 'o_t2r0i');
  expect(copy.parent).toBe('o_t2r2');
  expect((await kids(page, 'o_t2r2')).at(-1)).toBe(copy.id);
  // Cắt rồi dán vào Block khác: bản gốc mất khỏi chỗ cũ, bản dán nằm ở đích.
  await row(page, 'o_t2r1i').click();
  await page.keyboard.press('Control+x');
  await row(page, 'o_t2r0').click();
  await page.keyboard.press('Control+v');
  await page.waitForTimeout(150); // Ctrl V chờ sự kiện paste 30 ms
  const after = await objs(page);
  expect(after.filter((o) => o.name === 'Hình cat').map((o) => o.parent)).toEqual(['o_t2r0']);
});

test('5. Chọn một đối tượng rồi Ctrl V: bản sao nằm ngay sau đối tượng đó', async ({ page }) => {
  await openWords(page);
  await row(page, 'o_t2r0i').click();
  await page.keyboard.press('Control+c');
  await row(page, 'o_t2r1i').click();
  await page.keyboard.press('Control+v');
  await page.waitForTimeout(150); // Ctrl V chờ sự kiện paste 30 ms
  const list = await kids(page, 'o_t2r1');
  const copy = (await objs(page)).find((o) => o.name === 'Hình dog' && o.id !== 'o_t2r0i');
  expect(list.indexOf(copy.id)).toBe(list.indexOf('o_t2r1i') + 1);
});

test('6. Tay nắm chia hai nửa thanh bên: kéo, nhớ sau khi tải lại, nháy đúp về bằng nhau', async ({
  page,
}) => {
  await openSample(page);
  const h = async () => [
    (await page.getByTestId('sb-slides').boundingBox())!.height,
    (await page.getByTestId('sb-layers').boundingBox())!.height,
  ];
  const [a0, b0] = await h();
  expect(Math.abs(a0 - b0)).toBeLessThanOrEqual(4);
  const box = (await page.getByTestId('sb-split').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y - 150, { steps: 6 });
  await page.mouse.up();
  const [a1, b1] = await h();
  expect(a0 - a1).toBeGreaterThan(120);
  expect(b1 - b0).toBeGreaterThan(120);
  await page.reload();
  await expect(page.getByTestId('canvas')).toBeVisible();
  const [a2] = await h();
  expect(Math.abs(a2 - a1)).toBeLessThanOrEqual(4);
  await page.getByTestId('sb-split').dblclick();
  const [a3, b3] = await h();
  expect(Math.abs(a3 - b3)).toBeLessThanOrEqual(4);
});

test('7. Danh sách trong Lesson plan hiện dấu đầu dòng khi soạn', async ({ page }) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  await page.getByTestId('info-row').filter({ hasText: 'Lesson plan' }).click();
  const marks = page.getByTestId('canvas').getByTestId('list-marks').first();
  await expect(marks).toBeVisible();
  await expect(marks.locator('span')).toHaveCount(4);
  await expect(marks.locator('span').first()).toHaveText('•');
});

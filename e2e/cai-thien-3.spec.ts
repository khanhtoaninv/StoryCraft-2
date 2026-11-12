// Đợt cải thiện 3 (sau kiểm tay mốc 0–4): thanh bên hai nửa (Scene / Slide · Layer / Đối tượng),
// đối tượng chỉ hiện ở layer, Base layer cố định, thanh Trash nằm ngang dưới màn thao tác.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  confirmIn,
  createCourse,
  dialog,
  dragScreen,
  objByName,
  objs,
  rectOf,
  selectInTree,
  slide,
  state,
  tool,
  toScreen,
  trash,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const box = (name: string, x: number, y: number, w = 100, h = 100) => ({ name, x, y, w, h });
const slides = (page: Page) => page.getByTestId('sb-slides');
const layers = (page: Page) => page.getByTestId('sb-layers');
const trashBar = (page: Page) => page.getByTestId('trash');
const trashRows = (page: Page) => trashBar(page).getByTestId('trash-row');

test('D1 + D11: thanh bên hai nửa; đối tượng chỉ hiện dưới layer, không hiện dưới slide', async ({
  page,
}) => {
  await addObjects(page, [box('A', 200, 200), box('B', 400, 200)]);
  await expect(slides(page).getByTestId('slide-row')).toHaveCount(1);
  await expect(slides(page).getByTestId('obj-row')).toHaveCount(0);
  await expect(layers(page).getByTestId('layer-row')).toHaveCount(1);
  await expect(layers(page).getByTestId('obj-row')).toHaveText(['B', 'A']);
  // Hai nửa cao gần bằng nhau, nửa Layer nằm dưới.
  const top = (await slides(page).boundingBox())!;
  const bottom = (await layers(page).boundingBox())!;
  expect(bottom.y).toBeGreaterThanOrEqual(top.y + top.height - 1);
  expect(Math.abs(top.height - bottom.height)).toBeLessThanOrEqual(4);
});

test('L2: layer đang soạn cũng thu gọn được; mở layer khác rồi bấm đối tượng thì vào layer đó', async ({
  page,
}) => {
  await addObjects(page, [box('Trên nền', 200, 200)]);
  const base = (await state(page)).layerId;
  await page.getByRole('button', { name: 'Thêm layer' }).click();
  const sub = (await state(page)).layerId;
  await addObjects(page, [box('Trên phụ', 500, 500)]);
  // Mặc định: layer đang soạn mở, layer khác thu.
  await expect(layers(page).getByTestId('obj-row')).toHaveText(['Trên phụ']);

  const subRow = page.locator(`[data-layer-row="${sub}"]`);
  await subRow.getByRole('button', { name: 'Thu gọn layer' }).click();
  await expect(layers(page).getByTestId('obj-row')).toHaveCount(0);
  expect((await state(page)).layerId).toBe(sub); // thu gọn không đổi layer đang soạn
  await subRow.getByRole('button', { name: 'Mở layer' }).click();
  await expect(layers(page).getByTestId('obj-row')).toHaveText(['Trên phụ']);

  const baseRow = page.locator(`[data-layer-row="${base}"]`);
  await baseRow.getByRole('button', { name: 'Mở layer' }).click();
  await expect(layers(page).getByTestId('obj-row')).toHaveText(['Trên phụ', 'Trên nền']);
  await layers(page).getByTestId('obj-row').filter({ hasText: 'Trên nền' }).click();
  const st = await state(page);
  expect(st.layerId).toBe(base);
  expect(st.sel).toEqual([(await objByName(page, 'Trên nền')).id]);
});

test('D11: Base layer không có nút xóa / nhân đôi, không kéo dời được; layer phụ thì có', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Thêm layer' }).click();
  const sl = await slide(page);
  const baseRow = page.locator(`[data-layer-row="${sl.layers[0].id}"]`);
  const subRow = page.locator(`[data-layer-row="${sl.layers[1].id}"]`);
  await expect(baseRow).toContainText('Base layer');
  await expect(baseRow.getByRole('button', { name: 'Xóa layer' })).toHaveCount(0);
  await expect(baseRow.getByRole('button', { name: 'Nhân đôi layer' })).toHaveCount(0);
  await expect(baseRow).not.toHaveAttribute('draggable', 'true');
  await expect(subRow.getByRole('button', { name: 'Xóa layer' })).toHaveCount(1);
  await expect(subRow).toHaveAttribute('draggable', 'true');
  // Kéo layer phụ thả lên Base layer: Base layer vẫn ở dưới cùng.
  await subRow.dragTo(baseRow);
  expect((await slide(page)).layers[0].base).toBe(true);
});

test('D2: thanh Trash nằm dưới màn thao tác, chỉ hiện đối tượng đã xóa của layer đang soạn', async ({
  page,
}) => {
  const stage = (await page.getByTestId('stage').boundingBox())!;
  const bar = (await trashBar(page).boundingBox())!;
  expect(bar.y).toBeGreaterThanOrEqual(stage.y + stage.height - 1);
  expect(bar.width).toBeGreaterThan(bar.height * 4); // thanh ngang
  await expect(page.getByTestId('sidebar').getByText('Trash')).toHaveCount(0);

  await addObjects(page, [box('A', 200, 200)]);
  const base = (await state(page)).layerId;
  await selectInTree(page, 'A');
  await page.keyboard.press('Control+x'); // Ctrl X = đưa vào Trash, không hỏi
  await expect(dialog(page)).toHaveCount(0);
  await expect(trashRows(page)).toHaveText(['A']);

  await page.getByRole('button', { name: 'Thêm layer' }).click();
  await expect(trashRows(page)).toHaveCount(0); // layer mới: Trash của layer này trống
  await addObjects(page, [box('B', 500, 500)]);
  await selectInTree(page, 'B');
  await page.keyboard.press('Control+x');
  await expect(trashRows(page)).toHaveText(['B']);
  expect(await trash(page)).toHaveLength(2); // dữ liệu: Trash của slide giữ cả hai

  await page.locator(`[data-layer-row="${base}"]`).click();
  await expect(trashRows(page)).toHaveText(['A']);
});

test('D2: bấm mục trong Trash = khôi phục; nút ✕ ở góc = xóa hẳn (luôn hỏi)', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), box('B', 500, 200)]);
  await selectInTree(page, 'A');
  await page.keyboard.press('Control+x');
  await selectInTree(page, 'B');
  await page.keyboard.press('Control+x');
  await expect(trashRows(page)).toHaveCount(2);

  await trashBar(page).getByRole('button', { name: 'Khôi phục A' }).click();
  expect(await objByName(page, 'A')).toMatchObject({ x: 200, y: 200 });
  await expect(trashRows(page)).toHaveText(['B']);

  // Nút ✕ nằm ở góc trên phải của mục.
  const item = (await trashRows(page).first().boundingBox())!;
  const x = (await trashBar(page).getByRole('button', { name: 'Xóa hẳn B' }).boundingBox())!;
  expect(x.x + x.width / 2).toBeGreaterThan(item.x + item.width - 14);
  expect(x.y + x.height / 2).toBeLessThan(item.y + 14);
  await trashBar(page).getByRole('button', { name: 'Xóa hẳn B' }).click();
  await expect(dialog(page)).toContainText('Xóa hẳn "B"?');
  await confirmIn(page, 'Thôi');
  await expect(trashRows(page)).toHaveCount(1);
  await trashBar(page).getByRole('button', { name: 'Xóa hẳn B' }).click();
  await confirmIn(page, 'Xóa hẳn');
  await expect(trashRows(page)).toHaveCount(0);
  expect(await trash(page)).toHaveLength(0);
});

test('D2: kéo đối tượng thả xuống thanh Trash = đưa vào Trash; hoàn tác được', async ({ page }) => {
  await addObjects(page, [box('A', 800, 400, 200, 200), box('B', 300, 300)]);
  const r = await rectOf(page, 'A');
  const from = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  const bar = (await trashBar(page).boundingBox())!;
  await dragScreen(
    page,
    from,
    { x: bar.x + bar.width / 2, y: bar.y + bar.height / 2 },
    { before: async () => expect(trashBar(page)).toHaveAttribute('data-hot', '1') },
  );
  await expect(dialog(page)).toHaveCount(0);
  expect((await objs(page)).map((o) => o.name)).toEqual(['B']);
  await expect(trashRows(page)).toHaveText(['A']);
  await expect(trashBar(page)).not.toHaveAttribute('data-hot', '1');
  await page.keyboard.press('Control+z');
  expect((await objs(page)).map((o) => o.name)).toEqual(['A', 'B']);
  expect(await objByName(page, 'A')).toMatchObject({ x: 800, y: 400 });
  await expect(trashRows(page)).toHaveCount(0);
});

test('D2: Content Card và Quiz Card cũng vào Trash và khôi phục được', async ({ page }) => {
  const library = page.getByTestId('card-library');
  await tool(page, 'Content Card').click();
  await library.locator('button.cl-item[data-preset="media-vertical"]').click();
  await tool(page, 'Quiz Card').click();
  await library.locator('button.cl-item[data-preset="choice-abcd"]').click();
  await expect(library).toHaveCount(0);
  expect((await objs(page)).map((o) => o.type)).toEqual(['contentCard', 'quizCard']);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+x');
  await expect(trashRows(page)).toHaveCount(2);
  await trashRows(page)
    .first()
    .getByRole('button', { name: /^Khôi phục/ })
    .click();
  await trashRows(page)
    .first()
    .getByRole('button', { name: /^Khôi phục/ })
    .click();
  expect((await objs(page)).map((o) => o.type).sort()).toEqual(['contentCard', 'quizCard']);
  expect(await trash(page)).toHaveLength(0);
});

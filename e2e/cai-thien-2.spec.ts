// Đợt cải thiện 2 (Block, sau kiểm tay mốc 0–4): bảng thumbnail mẫu Block, mẫu theo hàng,
// thêm hàng / cột / ô, lấp đầy, đặt lại khoảng cách và lề, bắt dính khi đổi cỡ trong Block.
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  createCourse,
  dragScreen,
  objByName,
  objs,
  rectOf,
  selectInTree,
  state,
  tool,
  toScreen,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const near = (a: number, b: number, tol = 2) =>
  expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(tol);
const panel = (page: Page) => page.getByTestId('panel');
const quick = (page: Page) => page.getByTestId('quick-menu');
const qpop = (page: Page) => page.getByTestId('quick-pop');
const picker = (page: Page) => page.getByTestId('template-library');
const block = (
  id: string,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  dir: 'row' | 'column' = 'column',
  extra: Record<string, unknown> = {},
) => ({
  id,
  name,
  type: 'block',
  x,
  y,
  w,
  h,
  clip: false,
  layout: {
    mode: 'flex',
    dir,
    wrap: false,
    gap: 20,
    padding: 20,
    justify: 'start',
    align: 'start',
  },
  ...extra,
});
const kid = (name: string, parent: string, order: number, extra: Record<string, unknown> = {}) => ({
  name,
  parent,
  order,
  w: 100,
  h: 100,
  sizing: { w: 'fixed', h: 'fixed' },
  ...extra,
});
const flow = async (page: Page, parentId: string) =>
  (await objs(page))
    .filter((o) => o.parent === parentId && !o.free)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const handle = async (page: Page, id: string) => {
  const b = (await page.getByTestId(`handle-${id}`).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('D6: bấm nút Block mở bảng thumbnail; chọn mẫu thì chèn và bảng đóng', async ({ page }) => {
  await tool(page, 'Block').click();
  await expect(picker(page)).toBeVisible();
  const items = picker(page).locator('[data-key^="block:"]');
  await expect(items).toHaveCount(7);
  // Mỗi mẫu có hình thu nhỏ và tên.
  await expect(picker(page).locator('[data-key^="block:"] svg.bp-thumb')).toHaveCount(7);
  await expect(items.first()).toContainText('Trống');
  expect(await objs(page)).toHaveLength(0); // mở bảng chưa chèn gì
  await picker(page).getByRole('button', { name: '2 cột' }).click();
  await expect(picker(page)).toHaveCount(0);
  const list = await objs(page);
  expect(list.map((o) => o.name)).toEqual(['Block', 'Cột 1', 'Cột 2']);
  // Esc đóng bảng, không chèn.
  await tool(page, 'Block').click();
  await page.keyboard.press('Escape');
  await expect(picker(page)).toHaveCount(0);
  expect(await objs(page)).toHaveLength(3);
});

test('L6: mẫu 1 cột có Block con như 2 cột, 3 cột (đều thấy viền Block con)', async ({ page }) => {
  await tool(page, 'Block').click();
  await picker(page).getByRole('button', { name: '1 cột' }).click();
  const list = await objs(page);
  expect(list.map((o) => o.type)).toEqual(['block', 'block']);
  expect(list[1]).toMatchObject({ name: 'Cột 1', parent: list[0].id });
  await expect(canvas(page).locator('[data-type="block"]')).toHaveCount(2);
});

test('L5 + D10: nhân đôi hàng tạo hàng mới bên dưới; "+ Thêm hàng" thêm hàng cùng cấu trúc', async ({
  page,
}) => {
  await tool(page, 'Block').click();
  // Mẫu "Hàng 2 ô" đã bỏ khỏi thực đơn (đợt dùng thử B1-01): dùng mẫu Ảnh – Chữ (một hàng, 2 con).
  await picker(page).getByRole('button', { name: 'Ảnh – Chữ' }).click();
  const root = await objByName(page, 'Các hàng');
  await selectInTree(page, 'Hàng');
  await page.keyboard.press('Control+d');
  let rows = await flow(page, root.id);
  expect(rows).toHaveLength(2);
  // Hai hàng xếp dọc (không phải 4 ô trên cùng một hàng), mỗi hàng 2 ô.
  await page.waitForTimeout(100);
  const g = async (id: string) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    page.evaluate((i) => (window as any).__sc.geom.get(i), id) as Promise<{
      x: number;
      y: number;
      w: number;
      h: number;
    }>;
  const [r1, r2] = await Promise.all(rows.map((r) => g(r.id)));
  near(r1.x, r2.x);
  near(r1.h, r2.h);
  near(r2.y, r1.y + r1.h + 20);
  for (const r of rows) expect(await flow(page, r.id)).toHaveLength(2);

  // Quick menu của Block ngoài: "+ Thêm hàng" nhân đôi hàng cuối, tên tăng số.
  await selectInTree(page, 'Các hàng');
  await quick(page).getByRole('button', { name: '+ Hàng' }).click();
  rows = await flow(page, root.id);
  expect(rows).toHaveLength(3);
  expect(await flow(page, rows[2].id)).toHaveLength(2);
  expect(await objs(page)).toHaveLength(1 + 3 * 5);
  // Một lần thêm là một bước hoàn tác.
  await page.keyboard.press('Control+z');
  expect(await flow(page, root.id)).toHaveLength(2);
});

test('D10: lưới "+ Thêm hàng" thêm đủ một hàng ô; Block trống thì thêm Block con', async ({
  page,
}) => {
  await tool(page, 'Block').click();
  await picker(page).getByRole('button', { name: 'Lưới', exact: true }).click();
  // Bản 0.6.9: lưới không còn "+ Thêm ô"; thêm hàng / cột tạo đủ ô trống cho cả hàng / cột.
  await panel(page).getByRole('button', { name: '+ Thêm hàng' }).click();
  const grid = await objByName(page, 'Lưới');
  expect(await flow(page, grid.id)).toHaveLength(6);
  expect(grid.layout).toMatchObject({ cols: 2, rows: 3 });

  await tool(page, 'Block').click();
  await picker(page).getByRole('button', { name: 'Trống' }).click();
  const empty = (await state(page)).sel[0];
  await quick(page).getByRole('button', { name: '+ Hàng' }).click();
  const kids = await flow(page, empty);
  expect(kids).toHaveLength(1);
  expect(kids[0]).toMatchObject({
    type: 'block',
    name: 'Hàng 1',
    sizing: { w: 'fill', h: 'fill' },
  });
});

test('D7: nhấp đúp tay nắm cạnh hoặc bấm "Lấp đầy ngang" để con lấp đầy Block', async ({
  page,
}) => {
  await addObjects(page, [block('o_b', 'Khối', 200, 200, 700, 500), kid('K', 'o_b', 0)]);
  await selectInTree(page, 'K');
  expect((await rectOf(page, 'K')).w).toBe(100);
  const e = await handle(page, 'e');
  await page.mouse.dblclick(e.x, e.y);
  expect((await objByName(page, 'K')).sizing).toMatchObject({ w: 'fill', h: 'fixed' });
  near((await rectOf(page, 'K')).w, 660);

  // Quick menu (0.6.10): lấp đầy nằm trong popover "Trong Block".
  const inBlock = () => quick(page).getByRole('button', { name: 'Trong Block' }).click();
  await inBlock();
  const fillW = qpop(page).getByRole('button', { name: '↔ Lấp đầy ngang' });
  await expect(fillW).toHaveAttribute('aria-pressed', 'true');
  // Bấm lần nữa: về cỡ cố định bằng cỡ đang hiển thị.
  await fillW.click();
  expect(await objByName(page, 'K')).toMatchObject({ w: 660, sizing: { w: 'fixed' } });
  await inBlock();
  const fillH = qpop(page).getByRole('button', { name: '↕ Lấp đầy dọc' });
  await fillH.click();
  near((await rectOf(page, 'K')).h, 460);
  await inBlock();
  await expect(fillH).toHaveAttribute('aria-pressed', 'true');
});

test('D8: "Đặt lại khoảng cách và lề" đưa Block về thông số gốc', async ({ page }) => {
  await tool(page, 'Block').click();
  await picker(page).getByRole('button', { name: 'Trống' }).click();
  const reset = page.getByTestId('spacing-reset');
  await expect(reset).toBeDisabled();
  await panel(page).getByLabel('Khoảng cách', { exact: true }).fill('64');
  await page.keyboard.press('Enter');
  await panel(page).getByLabel('Lề trong', { exact: true }).fill('48');
  await page.keyboard.press('Enter');
  expect((await objByName(page, 'Block')).layout).toMatchObject({ gap: 64, padding: 48 });
  await expect(reset).toBeEnabled();
  await reset.click();
  // Thông số gốc của Block (đợt dùng thử B1-02, 0.10.2): khoảng cách 20, lề 5.
  expect((await objByName(page, 'Block')).layout).toMatchObject({ gap: 20, padding: 5 });
  // Nút trên quick menu làm cùng việc.
  await panel(page).getByLabel('Khoảng cách', { exact: true }).fill('10');
  await page.keyboard.press('Enter');
  // Quick menu: nút Khoảng cách mở ô số kèm nút Đặt lại (đợt dùng thử B1-06).
  await quick(page).getByRole('button', { name: 'Khoảng cách' }).click();
  await page.getByTestId('quick-gap').getByRole('button', { name: 'Đặt lại' }).click();
  expect((await objByName(page, 'Block')).layout.gap).toBe(20);
});

test('D9: liên kết lề bật thì chỉ có một ô lề; tắt thì hiện bốn ô từng cạnh', async ({ page }) => {
  await addObjects(page, [block('o_b', 'Khối', 200, 200, 700, 500)]);
  await selectInTree(page, 'Khối');
  const link = page.getByTestId('pad-link');
  await expect(link).toHaveAttribute('aria-pressed', 'true');
  await expect(panel(page).getByLabel('Lề trái')).toHaveCount(0);
  await link.click();
  await expect(panel(page).getByLabel('Lề trái')).toBeVisible();
  await panel(page).getByLabel('Lề trái', { exact: true }).fill('80');
  await page.keyboard.press('Enter');
  expect((await objByName(page, 'Khối')).layout.padding).toEqual([20, 20, 20, 80]);
  // Bật lại liên kết rồi sửa "Lề trong": cả bốn cạnh bằng nhau.
  await link.click();
  await panel(page).getByLabel('Lề trong', { exact: true }).fill('30');
  await page.keyboard.press('Enter');
  expect((await objByName(page, 'Khối')).layout.padding).toBe(30);
});

test('D10: đổi cỡ con trong Block bắt dính vào mép trong của Block cha', async ({ page }) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200, 700, 500),
    kid('K', 'o_b', 0, { w: 300 }),
  ]);
  await selectInTree(page, 'K');
  const e = await handle(page, 'e');
  // Mép trong bên phải của Block ở x = 200 + 700 − 20 = 880; thả lệch 4 đơn vị vẫn hít đúng mép.
  const to = await toScreen(page, 884, 0);
  await dragScreen(page, e, { x: to.x, y: e.y });
  expect((await objByName(page, 'K')).w).toBe(660);
});

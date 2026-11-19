// 0.10.1: tay nắm chia vùng Block (các con luôn phủ đầy Block mẹ).
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  createCourse,
  dragScreen,
  objs,
  openSample,
  rectOf,
  selectInTree,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */
test.use({ viewport: { width: 1600, height: 900 } });

const blk = (id: string, name: string, layout: Record<string, unknown>) => ({
  id,
  name,
  type: 'block',
  x: 200,
  y: 150,
  w: 900,
  h: 600,
  layout: { gap: 0, padding: 0, justify: 'start', align: 'stretch', ...layout },
});
const pane = (id: string, name: string, parent: string, order: number, extra = {}) => ({
  id,
  name,
  type: 'block',
  parent,
  order,
  w: 100,
  h: 100,
  sizing: { w: 'fill', h: 'fill' },
  layout: { mode: 'flex', dir: 'column', gap: 0, padding: 0 },
  style: { fill: '#7777cc' },
  ...extra,
});
/** Điểm bấm trên một đường chia, lệch khỏi giữa đường (giữa đường là tay nắm Khoảng cách có sẵn). */
const grab = async (page: Page, i: number) => {
  const b = (await handles(page).nth(i).boundingBox())!;
  return b.height > b.width
    ? { x: b.x + b.width / 2, y: b.y + b.height * 0.2 }
    : { x: b.x + b.width * 0.2, y: b.y + b.height / 2 };
};
const handles = (page: Page) => page.locator('[data-testid^="handle-split-"]');

test('flex 3 vùng: chọn mẹ thấy 2 đường; kéo một đường, tổng vẫn phủ đầy; chọn con chỉ thấy cạnh của nó', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    blk('b', 'Mẹ', { mode: 'flex', dir: 'row' }),
    pane('a', 'A', 'b', 0),
    pane('c', 'B', 'b', 1),
    pane('d', 'C', 'b', 2),
  ]);
  await selectInTree(page, 'Mẹ');
  await page.screenshot({ path: '/tmp/shots/1-chon-me.png' });
  await expect(handles(page)).toHaveCount(2);
  const before = [await rectOf(page, 'A'), await rectOf(page, 'B'), await rectOf(page, 'C')];
  const mother = await rectOf(page, 'Mẹ');
  const from = await grab(page, 0);
  await dragScreen(page, from, { x: from.x + 60, y: from.y });
  await page.screenshot({ path: '/tmp/shots/2-sau-keo.png' });
  const after = [await rectOf(page, 'A'), await rectOf(page, 'B'), await rectOf(page, 'C')];
  expect(after[0].w).toBeGreaterThan(before[0].w + 10);
  expect(after[1].w).toBeLessThan(before[1].w - 10);
  expect(Math.abs(after[2].w - before[2].w)).toBeLessThan(1);
  // Phủ đầy, không hở, không chồng.
  expect(after[0].x).toBeCloseTo(mother.x, 0);
  expect(after[0].x + after[0].w).toBeCloseTo(after[1].x, 0);
  expect(after[1].x + after[1].w).toBeCloseTo(after[2].x, 0);
  expect(after[2].x + after[2].w).toBeCloseTo(mother.x + mother.w, 0);
  // Kéo quá tay: vùng B không nhỏ hơn 10% mẹ.
  const f2 = await grab(page, 0);
  await dragScreen(page, f2, { x: f2.x + 900, y: f2.y });
  const far = await rectOf(page, 'B');
  expect(far.w).toBeGreaterThanOrEqual(mother.w * 0.1 - 1);
  // Chọn con giữa: hai cạnh; chọn con đầu: một cạnh.
  await selectInTree(page, 'B');
  await expect(handles(page)).toHaveCount(2);
  await selectInTree(page, 'A');
  await expect(handles(page)).toHaveCount(1);
  await page.screenshot({ path: '/tmp/shots/3-chon-con.png' });
  // Hoàn tác một lần: kéo liên tục gộp thành ít bước.
  const grows = (await objs(page))
    .filter((o: any) => o.parent === 'b')
    .map((o: any) => o.sizing.grow);
  expect(grows.every((g: number) => g > 0)).toBe(true);
});

test('lưới 2×2: đường dọc và ngang là cả cột / cả hàng; con vẫn chữ nhật phủ đầy', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    blk('g', 'Lưới', { mode: 'grid', cols: 2, rows: 2 }),
    pane('p1', 'P1', 'g', 0),
    pane('p2', 'P2', 'g', 1),
    pane('p3', 'P3', 'g', 2),
    pane('p4', 'P4', 'g', 3),
  ]);
  await selectInTree(page, 'Lưới');
  await expect(handles(page)).toHaveCount(2);
  const from = await grab(page, 0);
  await dragScreen(page, from, { x: from.x + 80, y: from.y });
  const r = await Promise.all(['P1', 'P2', 'P3', 'P4'].map((n) => rectOf(page, n)));
  const m = await rectOf(page, 'Lưới');
  expect(r[0].w).toBeCloseTo(r[2].w, 0); // cả cột đổi cùng nhau
  expect(r[1].w).toBeCloseTo(r[3].w, 0);
  expect(r[0].w).toBeGreaterThan(r[1].w + 20);
  expect(r[0].w + r[1].w).toBeCloseTo(m.w, 0);
  await page.screenshot({ path: '/tmp/shots/4-luoi.png' });
  await selectInTree(page, 'P4');
  await expect(handles(page)).toHaveCount(2);
  await selectInTree(page, 'P1');
  await expect(handles(page)).toHaveCount(2);
});

test('Block thường con cỡ cố định: không có tay nắm cho đến khi bấm Phủ đầy', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    blk('k', 'Thường', { mode: 'flex', dir: 'row' }),
    {
      id: 'k1',
      name: 'K1',
      type: 'block',
      parent: 'k',
      order: 0,
      w: 100,
      h: 100,
      sizing: { w: 'fixed', h: 'fixed' },
      layout: { mode: 'flex', dir: 'column' },
    },
    {
      id: 'k2',
      name: 'K2',
      type: 'block',
      parent: 'k',
      order: 1,
      w: 100,
      h: 100,
      sizing: { w: 'fixed', h: 'fixed' },
      layout: { mode: 'flex', dir: 'column' },
    },
  ]);
  await selectInTree(page, 'Thường');
  await expect(handles(page)).toHaveCount(0);
  await page.getByTestId('block-fill').click();
  await expect(handles(page)).toHaveCount(1);
  const m = await rectOf(page, 'Thường');
  const a = await rectOf(page, 'K1');
  const b = await rectOf(page, 'K2');
  expect(a.w + b.w).toBeCloseTo(m.w, 0);
  await page.screenshot({ path: '/tmp/shots/5-phu-day.png' });
  void canvas;
});

test('0.10.2: chọn Block mẹ thấy cả đường chia của Block con, cháu lồng bên trong', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [
    blk('r', 'Gốc', { mode: 'flex', dir: 'row' }),
    pane('c1', 'Con1', 'r', 0, { layout: { mode: 'flex', dir: 'column', gap: 0, padding: 0 } }),
    pane('c2', 'Con2', 'r', 1, { layout: { mode: 'flex', dir: 'column', gap: 0, padding: 0 } }),
    pane('g1', 'Cháu1', 'c1', 0),
    pane('g2', 'Cháu2', 'c1', 1),
    pane('g3', 'Cháu3', 'c2', 0),
    pane('g4', 'Cháu4', 'c2', 1),
  ]);
  await selectInTree(page, 'Gốc');
  // 1 đường dọc của Gốc + 1 đường ngang trong mỗi con.
  await expect(handles(page)).toHaveCount(3);
  await selectInTree(page, 'Con1');
  // Đường ngang của chính Con1 + đường dọc của mẹ.
  await expect(handles(page)).toHaveCount(2);
  await selectInTree(page, 'Cháu1');
  await expect(handles(page)).toHaveCount(1);
});

test('0.10.3: Block gốc của Task (khóa) vẫn có tay chia vùng của con và tay lề / khoảng cách', async ({
  page,
}) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  await page.getByTestId('add-task').click();
  await page.getByRole('menuitem', { name: 'Reading' }).click();
  await selectInTree(page, 'Block gốc');
  const root = (await objs(page)).find((o: any) => o.name === 'Block gốc');
  expect(root.locked).toBe(true);
  // Đường chia dọc giữa Content Card và Quiz Card (Block "Nội dung" bên trong).
  await expect(handles(page)).toHaveCount(1);
  await expect(page.locator('.ov-gap').first()).toBeVisible();
});

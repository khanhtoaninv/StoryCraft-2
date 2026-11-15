// Mốc 3 · Block (dàn trang) (KE-HOACH-DUNG.md).
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  confirmIn,
  course,
  courseMenu,
  createCourse,
  dialog,
  dragObjectTo,
  dragScreen,
  objByName,
  objs,
  pickFromSplit,
  rectOf,
  saved,
  selectInTree,
  state,
  toScreen,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const near = (a: number, b: number, tol = 2) =>
  expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(tol);
const panel = (page: Page) => page.getByTestId('panel');
const flex = (dir: 'row' | 'column', extra: Record<string, unknown> = {}) => ({
  mode: 'flex',
  dir,
  wrap: false,
  gap: 20,
  padding: 20,
  justify: 'start',
  align: 'stretch',
  ...extra,
});
const block = (
  id: string,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  dir: 'row' | 'column' = 'column',
  extra: Record<string, unknown> = {},
) => ({ id, name, type: 'block', x, y, w, h, layout: flex(dir), clip: false, ...extra });
const kid = (name: string, parent: string, order: number, extra: Record<string, unknown> = {}) => ({
  name,
  parent,
  order,
  w: 100,
  h: 100,
  sizing: { w: 'fill', h: 'fixed' },
  ...extra,
});
/** Con trong dòng dàn trang của một Block, theo thứ tự. */
const flow = async (page: Page, parentId: string) =>
  (await objs(page))
    .filter((o) => o.parent === parentId && !o.free)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
const geomById = (page: Page, id: string) =>
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  page.evaluate((i) => (window as any).__sc.geom.get(i), id) as Promise<{
    x: number;
    y: number;
    w: number;
    h: number;
  }>;

test('dựng "3 hàng, mỗi hàng ảnh + nội dung" bằng Block lồng; nhân đôi, đổi thứ tự, thêm hàng', async ({
  page,
}) => {
  // Mẫu "Hàng ảnh–chữ": Block ngoài dàn dọc chứa sẵn một hàng (ảnh + khối nội dung) lấp đầy.
  await pickFromSplit(page, 'Block', 'Hàng ảnh–chữ');
  expect(await objs(page)).toHaveLength(6); // gốc + hàng (Block) + hình + Block nội dung + 2 text
  const root = await objByName(page, 'Các hàng');
  const rr = await geomById(page, root.id);
  let rows = await flow(page, root.id);
  expect(rows.map((r) => r.name)).toEqual(['Hàng']);
  await page.waitForTimeout(100);
  const one = await geomById(page, rows[0].id);
  near(one.w, rr.w - 40);
  near(one.h, rr.h - 40);
  await selectInTree(page, 'Hàng');
  expect((await state(page)).sel).toEqual([rows[0].id]);

  // Nhân đôi hàng hai lần → 3 hàng, mỗi hàng đủ 5 đối tượng, các hàng tự chia đều chiều cao.
  await page.keyboard.press('Control+d');
  await page.keyboard.press('Control+d');
  rows = await flow(page, root.id);
  expect(rows).toHaveLength(3);
  expect(await objs(page)).toHaveLength(1 + 3 * 5);
  await page.waitForTimeout(100);
  const hs = await Promise.all(rows.map((r) => geomById(page, r.id)));
  near(hs[0].h, (rr.h - 40 - 2 * 20) / 3);
  near(hs[1].h, hs[0].h, 1);
  near(hs[2].h, hs[0].h, 1);
  near(hs[1].y, hs[0].y + hs[0].h + 20);
  // Trong mỗi hàng: hình cố định bên trái, khối nội dung lấp phần còn lại.
  for (const r of rows) {
    const kids = await flow(page, r.id);
    expect(kids.map((k) => k.type)).toEqual(['image', 'block']);
    const [img, content] = await Promise.all(kids.map((k) => geomById(page, k.id)));
    const row = await geomById(page, r.id);
    near(img.x + img.w + 20 + content.w, row.x + row.w, 3); // hàng không có lề
    expect((await flow(page, kids[1].id)).map((k) => k.type)).toEqual(['text', 'text']);
  }

  // Đổi thứ tự hàng: đưa hàng đầu ra sau.
  await selectInTree(page, 'Các hàng');
  await panel(page).getByRole('button', { name: 'Đưa Hàng ra sau' }).first().click();
  expect((await flow(page, root.id)).map((r) => r.id)).toEqual([
    rows[1].id,
    rows[0].id,
    rows[2].id,
  ]);

  // Thêm hàng thứ tư → các hàng tự giãn lại (thấp hơn, vẫn đều nhau, không tràn).
  await page.locator(`[data-oid-row="${rows[2].id}"]`).click();
  await page.keyboard.press('Control+d');
  const four = await flow(page, root.id);
  expect(four).toHaveLength(4);
  await page.waitForTimeout(100);
  const h4 = await Promise.all(four.map((r) => geomById(page, r.id)));
  near(h4[0].h, (rr.h - 40 - 3 * 20) / 4);
  expect(h4[0].h).toBeLessThan(hs[0].h);
  near(h4[3].y + h4[3].h, rr.y + rr.h - 20, 3);
});

test('đối tượng "tự do" giữ đúng vị trí khi Block đổi cỡ; con lấp đầy thì giãn theo', async ({
  page,
}) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200, 800, 400),
    kid('K', 'o_b', 0, { sizing: { w: 'fill', h: 'fill' } }),
    { name: 'F', parent: 'o_b', order: 1, free: true, x: 50, y: 60, w: 100, h: 100 },
  ]);
  expect(await rectOf(page, 'F')).toEqual({ x: 250, y: 260, w: 100, h: 100 });
  expect(await rectOf(page, 'K')).toEqual({ x: 220, y: 220, w: 760, h: 360 });

  await selectInTree(page, 'Khối');
  await panel(page).getByLabel('W', { exact: true }).fill('1000');
  await page.keyboard.press('Enter');
  await panel(page).getByLabel('H', { exact: true }).fill('600');
  await page.keyboard.press('Enter');
  expect(await rectOf(page, 'F')).toEqual({ x: 250, y: 260, w: 100, h: 100 });
  expect(await rectOf(page, 'K')).toEqual({ x: 220, y: 220, w: 960, h: 560 });
  expect(await objByName(page, 'F')).toMatchObject({ x: 50, y: 60 });

  // Dời Block: con tự do đi theo (tọa độ tính từ góc Block cha).
  await panel(page).getByLabel('X', { exact: true }).fill('300');
  await page.keyboard.press('Enter');
  expect(await rectOf(page, 'F')).toMatchObject({ x: 350, y: 260 });
});

test('đổi tỉ lệ khung course thì Block dàn lại', async ({ page }) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200, 800, 400, 'row'),
    kid('K1', 'o_b', 0, { sizing: { w: 'fill', h: 'fill' } }),
    kid('K2', 'o_b', 1, { sizing: { w: 'fill', h: 'fill' } }),
  ]);
  expect(await rectOf(page, 'K1')).toMatchObject({ w: 370 });
  await courseMenu(page, /Tỉ lệ khung 4:3/);
  await confirmIn(page, 'Đổi');
  expect((await course(page)).frame).toEqual({ ratio: '4:3', w: 1440, h: 1080 });
  expect(await objByName(page, 'Khối')).toMatchObject({ x: 150, y: 200, w: 600, h: 400 });
  expect(await rectOf(page, 'K1')).toEqual({ x: 170, y: 220, w: 270, h: 360 });
  expect(await rectOf(page, 'K2')).toEqual({ x: 460, y: 220, w: 270, h: 360 });
  // Hoàn tác trả lại khung và bố cục cũ.
  await page.keyboard.press('Control+z');
  expect((await course(page)).frame.w).toBe(1920);
  expect(await rectOf(page, 'K1')).toMatchObject({ w: 370 });
});

test('lồng quá 6 cấp có cảnh báo; 6 cấp thì không', async ({ page }) => {
  const nest = (n: number) =>
    Array.from({ length: n }, (_, i) =>
      block(
        `o_n${i}`,
        `Cấp ${i + 1}`,
        100,
        100,
        1600,
        800,
        'column',
        i ? { parent: `o_n${i - 1}`, order: 0, sizing: { w: 'fill', h: 'fill' } } : {},
      ),
    );
  await addObjects(page, nest(6));
  await selectInTree(page, 'Cấp 1');
  await expect(page.getByTestId('depth-warn')).toHaveCount(0);
  await addObjects(page, [
    block('o_n6', 'Cấp 7', 0, 0, 100, 100, 'column', {
      parent: 'o_n5',
      order: 0,
      sizing: { w: 'fill', h: 'fill' },
    }),
  ]);
  await selectInTree(page, 'Cấp 1');
  await expect(page.getByTestId('depth-warn')).toContainText('7 cấp');
  await selectInTree(page, 'Cấp 7');
  await expect(page.getByTestId('depth-warn')).toBeVisible();
});

test('kéo thả vào Block có vạch chỉ chỗ thả; kéo trong Block đổi thứ tự; kéo ra ngoài thì rời Block', async ({
  page,
}) => {
  await addObjects(page, [
    block('o_l', 'Danh sách', 200, 150, 700, 600),
    kid('K1', 'o_l', 0),
    kid('K2', 'o_l', 1),
    { name: 'M', x: 1300, y: 150, w: 200, h: 120 },
  ]);
  const k1 = await rectOf(page, 'K1');
  const k2 = await rectOf(page, 'K2');
  await dragObjectTo(page, 'M', 400, (k1.y + k1.h + k2.y) / 2, {
    before: async () => expect(page.getByTestId('drop-line')).toBeVisible(),
  });
  expect((await flow(page, 'o_l')).map((o) => o.name)).toEqual(['K1', 'M', 'K2']);
  const m = await objByName(page, 'M');
  expect(m).toMatchObject({ parent: 'o_l', w: 200, h: 120 });
  expect(m.free ?? false).toBe(false);
  expect((await state(page)).scope).toBe('o_l');
  // Vị trí do Block tính: nằm giữa K1 và K2.
  const mr = await rectOf(page, 'M');
  near(mr.y, k1.y + k1.h + 20);
  near((await rectOf(page, 'K2')).y, mr.y + mr.h + 20);

  // Kéo trong Block để đổi thứ tự: đưa M lên đầu.
  await dragObjectTo(page, 'M', 400, k1.y + 5);
  expect((await flow(page, 'o_l')).map((o) => o.name)).toEqual(['M', 'K1', 'K2']);
  // Một lần thả là một bước hoàn tác.
  await page.keyboard.press('Control+z');
  expect((await flow(page, 'o_l')).map((o) => o.name)).toEqual(['K1', 'M', 'K2']);
  await page.keyboard.press('Control+y');

  // Kéo ra ngoài thì rời Block, nằm ở chỗ thả.
  await dragObjectTo(page, 'M', 1400, 800);
  const out = await objByName(page, 'M');
  expect(out.parent ?? null).toBeNull();
  near(out.x + out.w / 2, 1400, 4);
  near(out.y + out.h / 2, 800, 4);
  expect((await flow(page, 'o_l')).map((o) => o.name)).toEqual(['K1', 'K2']);
});

test('thả vào Block: mặc định lấp đầy ngang; "Tự do trong Block" bật ở quick menu', async ({
  page,
}) => {
  await addObjects(page, [
    block('o_l', 'Danh sách', 200, 150, 700, 600),
    kid('K1', 'o_l', 0),
    { name: 'N', x: 1300, y: 150, w: 200, h: 120 },
  ]);
  // Giữ Alt khi thả không còn đặt "tự do" (Alt + kéo dành cho nhân đôi).
  await dragObjectTo(page, 'N', 600, 500, { alt: true });
  let n = await objByName(page, 'N');
  expect(n).toMatchObject({ parent: 'o_l', sizing: { w: 'fill', h: 'fixed' } });
  expect(n.free ?? false).toBe(false);
  // Lấp đầy ngang: rộng bằng phần trong lề của Block.
  near((await rectOf(page, 'N')).w, 700 - 40);
  expect((await flow(page, 'o_l')).map((o) => o.name)).toEqual(['K1', 'N']);

  // Bật "Tự do trong Block" ở quick menu (popover "Trong Block"): giữ đúng chỗ đang hiển thị,
  // tọa độ tính từ góc Block.
  const before = await rectOf(page, 'N');
  const quick = page.getByTestId('quick-menu');
  const pop = page.getByTestId('quick-pop');
  await quick.getByRole('button', { name: 'Trong Block' }).click();
  await pop.getByRole('button', { name: 'Tự do trong Block' }).click();
  n = await objByName(page, 'N');
  expect(n).toMatchObject({ parent: 'o_l', free: true });
  near(n.x, before.x - 200, 2);
  near(n.y, before.y - 150, 2);
  await quick.getByRole('button', { name: 'Trong Block' }).click();
  await expect(pop.getByRole('button', { name: 'Tự do trong Block' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.keyboard.press('Escape');
  // Con tự do không chiếm chỗ trong dòng dàn trang.
  expect(await rectOf(page, 'K1')).toMatchObject({ x: 220, y: 170 });

  // Tắt "Tự do trong Block" ở Panel → về dòng dàn trang.
  await panel(page).getByRole('switch', { name: 'Tự do trong Block' }).click();
  expect((await objByName(page, 'N')).free ?? false).toBe(false);
  expect((await flow(page, 'o_l')).map((o) => o.name)).toEqual(['K1', 'N']);
});

test('Ctrl Alt G gói vào Block; "Bỏ Block" giữ con đúng chỗ', async ({ page }) => {
  await addObjects(page, [
    { name: 'A', x: 300, y: 300, w: 200, h: 100 },
    { name: 'B', x: 600, y: 300, w: 200, h: 100 },
  ]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await page.keyboard.press('Control+Alt+g');
  const list = await objs(page);
  const blk = list.find((o) => o.type === 'block');
  expect(blk).toMatchObject({ x: 300, y: 300, w: 500, h: 100 });
  expect(blk.layout.dir).toBe('row');
  expect((await flow(page, blk.id)).map((o) => o.name)).toEqual(['A', 'B']);
  expect((await state(page)).sel).toEqual([blk.id]);
  expect(await rectOf(page, 'A')).toMatchObject({ x: 300, y: 300 });

  await panel(page).getByRole('button', { name: 'Bỏ Block (giữ con)' }).click();
  const after = await objs(page);
  expect(after.map((o) => o.type)).toEqual(['image', 'image']);
  expect(after.every((o) => (o.parent ?? null) === null)).toBe(true);
  expect(await objByName(page, 'A')).toMatchObject({ x: 300, y: 300, w: 200, h: 100 });
  const b = await rectOf(page, 'B');
  expect(await objByName(page, 'B')).toMatchObject({ x: b.x, y: b.y });
});

test('báo tràn khi con vượt Block cha; bật "Cắt phần tràn"', async ({ page }) => {
  await addObjects(page, [
    block('o_s', 'Hẹp', 300, 300, 300, 200),
    kid('To', 'o_s', 0, { w: 600, sizing: { w: 'fixed', h: 'fixed' } }),
  ]);
  await expect(page.getByTestId('overflow-warn')).toHaveCount(1);
  await selectInTree(page, 'Hẹp');
  await panel(page).getByRole('switch', { name: 'Cắt phần tràn' }).click();
  expect((await objByName(page, 'Hẹp')).clip).toBe(true);
  await expect(canvas(page).locator('[data-oid="o_s"]')).toHaveCSS('overflow', 'hidden');
  // Hết tràn thì hết cảnh báo.
  await selectInTree(page, 'To');
  await panel(page)
    .getByLabel('Cỡ rộng trong Block')
    .getByRole('radio', { name: 'Lấp đầy' })
    .click();
  await expect(page.getByTestId('overflow-warn')).toHaveCount(0);
});

test('tay nắm khoảng cách và lề kéo được; một lần kéo là một bước hoàn tác', async ({ page }) => {
  await addObjects(page, [
    block('o_l', 'Danh sách', 300, 150, 700, 700),
    kid('K1', 'o_l', 0),
    kid('K2', 'o_l', 1),
  ]);
  await selectInTree(page, 'Danh sách');
  const g = (await page.getByTestId('handle-gap').boundingBox())!;
  const from = { x: g.x + g.width / 2, y: g.y + g.height / 2 };
  const k = (await toScreen(page, 0, 60)).y - (await toScreen(page, 0, 0)).y;
  await dragScreen(page, from, { x: from.x, y: from.y + k });
  near((await objByName(page, 'Danh sách')).layout.gap, 80, 3);
  near(
    (await rectOf(page, 'K2')).y,
    170 + 100 + (await objByName(page, 'Danh sách')).layout.gap,
    1,
  );

  const p = (await page.getByTestId('handle-pad').boundingBox())!;
  const pf = { x: p.x + p.width / 2, y: p.y + p.height / 2 };
  // Liên kết bốn cạnh lề mặc định bật: kéo lề trái thì cả bốn cạnh đổi, lưu thành một số.
  await expect(page.getByTestId('pad-link')).toHaveAttribute('aria-pressed', 'true');
  await dragScreen(page, pf, { x: pf.x + k / 2, y: pf.y });
  near((await objByName(page, 'Danh sách')).layout.padding, 50, 3);
  await page.keyboard.press('Control+z');
  expect((await objByName(page, 'Danh sách')).layout.padding).toBe(20);
  // Tắt liên kết: chỉ lề trái đổi, lưu thành [trên, phải, dưới, trái].
  await page.getByTestId('pad-link').click();
  await expect(page.getByTestId('pad-link')).toHaveAttribute('aria-pressed', 'false');
  await dragScreen(page, pf, { x: pf.x + k / 2, y: pf.y });
  const pad = (await objByName(page, 'Danh sách')).layout.padding;
  expect(pad.slice(0, 3)).toEqual([20, 20, 20]);
  near(pad[3], 50, 3);
  near((await rectOf(page, 'K1')).x, 300 + pad[3], 1);

  await page.keyboard.press('Control+z');
  expect((await objByName(page, 'Danh sách')).layout.padding).toBe(20);
  await page.keyboard.press('Control+z');
  expect((await objByName(page, 'Danh sách')).layout.gap).toBe(20);

  // Giữ Shift khi kéo: đổi cả bốn cạnh, lưu thành một số.
  const t = (await page.getByTestId('handle-pad-top').boundingBox())!;
  const tf = { x: t.x + t.width / 2, y: t.y + t.height / 2 };
  await page.keyboard.down('Shift');
  await dragScreen(page, tf, { x: tf.x, y: tf.y + k / 2 });
  await page.keyboard.up('Shift');
  const all = (await objByName(page, 'Danh sách')).layout.padding;
  expect(typeof all).toBe('number');
  near(all, 50, 3);
});

test('Panel Block: hướng, xuống dòng, lưới, căn; Panel "Trong Block"', async ({ page }) => {
  await addObjects(page, [
    block('o_l', 'Khối', 200, 200, 800, 400),
    kid('K1', 'o_l', 0, { sizing: { w: 'fixed', h: 'fixed' } }),
    kid('K2', 'o_l', 1, { sizing: { w: 'fixed', h: 'fixed' } }),
  ]);
  await selectInTree(page, 'Khối');
  await panel(page).getByLabel('Hướng').getByRole('radio', { name: '→ Ngang' }).click();
  expect((await objByName(page, 'Khối')).layout.dir).toBe('row');
  expect(await rectOf(page, 'K2')).toMatchObject({ x: 340, y: 220 });
  await panel(page).getByLabel('Căn theo trục chính').getByRole('radio', { name: 'Cuối' }).click();
  expect(await rectOf(page, 'K2')).toMatchObject({ x: 880 });
  await panel(page).getByLabel('Căn theo trục phụ').getByRole('radio', { name: 'Giữa' }).click();
  expect(await rectOf(page, 'K2')).toMatchObject({ y: 350 });
  await panel(page).getByRole('switch', { name: 'Xuống dòng khi hết chỗ' }).click();
  expect((await objByName(page, 'Khối')).layout.wrap).toBe(true);

  await panel(page).getByLabel('Kiểu dàn').getByRole('radio', { name: 'Lưới' }).click();
  expect((await objByName(page, 'Khối')).layout).toMatchObject({ mode: 'grid', cols: 2 });
  await expect(panel(page).getByLabel('Số cột')).toHaveValue('2');
  await expect(panel(page).getByLabel('Hướng')).toHaveCount(0); // thuộc tính không áp dụng thì không hiện
  near((await rectOf(page, 'K2')).x, 200 + 20 + 370 + 20);

  // Con trong Block: vị trí chỉ đọc, có mục "Trong Block".
  await selectInTree(page, 'K1');
  await expect(panel(page).getByLabel('X', { exact: true })).toHaveAttribute('readonly', '');
  await expect(panel(page).getByLabel('Cỡ rộng trong Block')).toBeVisible();
  await expect(page.getByTestId('breadcrumb')).toHaveText(/Base layer\s*›\s*Khối\s*›\s*K1/);
  await panel(page)
    .getByLabel('Cỡ cao trong Block')
    .getByRole('radio', { name: 'Lấp đầy' })
    .click();
  expect((await objByName(page, 'K1')).sizing).toMatchObject({ h: 'fill' });
});

test('bấm đúp Block để vào trong, Esc lùi từng cấp', async ({ page }) => {
  await addObjects(page, [
    block('o_a', 'Ngoài', 200, 200, 900, 500),
    block('o_i', 'Trong', 0, 0, 100, 100, 'column', {
      parent: 'o_a',
      order: 0,
      sizing: { w: 'fill', h: 'fill' },
    }),
    kid('Lá', 'o_i', 0, { sizing: { w: 'fill', h: 'fill' } }),
  ]);
  const leaf = await objByName(page, 'Lá');
  const r = await rectOf(page, 'Lá');
  const p = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.click(p.x, p.y);
  expect((await state(page)).sel).toEqual(['o_a']);
  await page.mouse.dblclick(p.x, p.y);
  expect(await state(page)).toMatchObject({ sel: ['o_i'], scope: 'o_a' });
  await page.mouse.dblclick(p.x, p.y);
  expect(await state(page)).toMatchObject({ sel: [leaf.id], scope: 'o_i' });
  await page.keyboard.press('Escape');
  expect(await state(page)).toMatchObject({ sel: ['o_i'], scope: 'o_a' });
  await page.keyboard.press('Escape');
  expect(await state(page)).toMatchObject({ sel: ['o_a'], scope: null });
  await page.keyboard.press('Escape');
  expect((await state(page)).sel).toEqual([]);
});

test('xóa và nhân bản Block kéo theo cả con cháu', async ({ page }) => {
  await addObjects(page, [
    block('o_l', 'Khối', 200, 200, 600, 400),
    kid('K1', 'o_l', 0),
    kid('K2', 'o_l', 1),
  ]);
  await selectInTree(page, 'Khối');
  await page.keyboard.press('Control+d');
  let list = await objs(page);
  expect(list).toHaveLength(6);
  const copy = list.filter((o) => o.type === 'block')[1];
  expect(copy).toMatchObject({ x: 220, y: 220 });
  expect(list.filter((o) => o.parent === copy.id)).toHaveLength(2);

  await page.keyboard.press('Delete');
  await confirmIn(page, 'Xóa');
  list = await objs(page);
  expect(list.map((o) => o.name)).toEqual(['Khối', 'K1', 'K2']);
  await expect(page.getByTestId('trash-row')).toHaveCount(1); // Trash chỉ hiện gốc
  await page.getByRole('button', { name: 'Khôi phục Khối' }).click();
  list = await objs(page);
  expect(list).toHaveLength(6);
  expect(list.filter((o) => o.parent === copy.id)).toHaveLength(2);
});

test('9 mẫu Block chèn được từ bảng thumbnail và cho dữ liệu hợp lệ', async ({ page }) => {
  // [số con trực tiếp của Block gốc, tổng số đối tượng của mẫu]
  const expectKids: Record<string, [number, number]> = {
    'Block trống': [0, 1],
    '1 cột': [1, 2],
    '2 cột': [2, 3],
    '3 cột': [3, 4],
    'Hàng 2 ô': [1, 4],
    'Hàng ảnh–chữ': [1, 6],
    'Lưới 2 × 2': [4, 5],
    'Lưới 3 × 2': [6, 7],
    'Danh sách dọc': [3, 4],
  };
  let total = 0;
  for (const [label, [n, all]] of Object.entries(expectKids)) {
    await pickFromSplit(page, 'Block', label);
    const sel = (await state(page)).sel;
    expect(sel).toHaveLength(1);
    const list = await objs(page);
    const root = list.find((o) => o.id === sel[0]);
    expect(root.type).toBe('block');
    expect(
      list.filter((o) => o.parent === root.id),
      label,
    ).toHaveLength(n);
    total += all;
    expect(list, label).toHaveLength(total);
  }
  expect((await objs(page)).filter((o) => o.name === 'Lưới').map((o) => o.layout)).toMatchObject([
    { mode: 'grid', cols: 2, rows: 2 },
    { mode: 'grid', cols: 3, rows: 2 },
  ]);
});

// ----- Bổ sung mốc 3: cỡ theo %, trọng số, min / max, lề từng cạnh, Mẫu của tôi -----

const advanced = (page: Page) =>
  panel(page).getByLabel('Mức thuộc tính').getByRole('radio', { name: 'Nâng cao' }).click();
const fillField = async (page: Page, label: string, value: string) => {
  await panel(page).getByLabel(label, { exact: true }).fill(value);
  await page.keyboard.press('Enter');
};

test('cỡ cố định theo % của Block cha; trọng số khi lấp đầy', async ({ page }) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200, 800, 400, 'row'),
    kid('K1', 'o_b', 0, { sizing: { w: 'fixed', h: 'fill' } }),
    kid('K2', 'o_b', 1, { sizing: { w: 'fill', h: 'fill' } }),
    kid('K3', 'o_b', 2, { sizing: { w: 'fill', h: 'fill' } }),
  ]);
  await selectInTree(page, 'K1');
  await fillField(page, 'Rộng theo % Block cha', '50');
  expect((await objByName(page, 'K1')).sizing).toMatchObject({ w: 'fixed', wPct: 50 });
  near((await rectOf(page, 'K1')).w, 380); // 50 % của phần trong lề (800 − 40)
  await expect(panel(page).getByLabel('W', { exact: true })).toHaveAttribute('readonly', '');

  // Block rộng ra thì con theo % rộng theo.
  await selectInTree(page, 'Khối');
  await fillField(page, 'W', '1000');
  near((await rectOf(page, 'K1')).w, 480);

  // Trọng số: K2 gấp đôi K3 trên phần còn lại.
  await selectInTree(page, 'K2');
  await fillField(page, 'Trọng số lấp đầy', '2');
  expect((await objByName(page, 'K2')).sizing.grow).toBe(2);
  const k2 = await rectOf(page, 'K2');
  const k3 = await rectOf(page, 'K3');
  near(k2.w, k3.w * 2, 2);
  near(480 + 20 + k2.w + 20 + k3.w, 960, 2);

  // Bỏ % (0) thì về cỡ px.
  await selectInTree(page, 'K1');
  await fillField(page, 'Rộng theo % Block cha', '0');
  expect((await objByName(page, 'K1')).sizing.wPct ?? null).toBeNull();
  expect((await rectOf(page, 'K1')).w).toBe(100);
});

test('rộng / cao nhỏ nhất, lớn nhất theo từng trục (Nâng cao)', async ({ page }) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200, 800, 400, 'row', {
      layout: { mode: 'flex', dir: 'row', gap: 20, padding: 20, align: 'start' },
    }),
    kid('K1', 'o_b', 0, { sizing: { w: 'fill', h: 'fixed' } }),
  ]);
  await selectInTree(page, 'K1');
  await expect(panel(page).getByLabel('Rộng lớn nhất')).toHaveCount(0); // Cơ bản: không hiện
  await advanced(page);
  expect((await rectOf(page, 'K1')).w).toBe(760);
  await fillField(page, 'Rộng lớn nhất', '300');
  expect((await rectOf(page, 'K1')).w).toBe(300);
  await fillField(page, 'Cao nhỏ nhất', '250');
  expect((await rectOf(page, 'K1')).h).toBe(250);
  expect((await objByName(page, 'K1')).sizing).toMatchObject({ max: 300, minH: 250 });
});

test('lề từng cạnh ở Panel khi tắt liên kết; bốn cạnh bằng nhau thì gộp thành một số', async ({
  page,
}) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200, 800, 400),
    kid('K1', 'o_b', 0, { sizing: { w: 'fill', h: 'fill' } }),
  ]);
  await selectInTree(page, 'Khối');
  // Liên kết bật: không hiện ô từng cạnh.
  await expect(panel(page).getByLabel('Lề trên')).toHaveCount(0);
  await page.getByTestId('pad-link').click();
  await fillField(page, 'Lề trên', '60');
  await fillField(page, 'Lề trái', '100');
  expect((await objByName(page, 'Khối')).layout.padding).toEqual([60, 20, 20, 100]);
  expect(await rectOf(page, 'K1')).toEqual({ x: 300, y: 260, w: 680, h: 320 });
  await expect(panel(page).getByLabel('Lề trong')).toHaveValue('—');
  await fillField(page, 'Lề trong', '30');
  expect((await objByName(page, 'Khối')).layout.padding).toBe(30);
  await fillField(page, 'Lề phải', '30');
  expect((await objByName(page, 'Khối')).layout.padding).toBe(30);
});

test('Mẫu của tôi: lưu Block, chèn lại từ thanh công cụ, xóa mẫu có hỏi', async ({ page }) => {
  await addObjects(page, [
    block('o_b', 'Hàng', 300, 300, 600, 200, 'row'),
    kid('K1', 'o_b', 0),
    kid('K2', 'o_b', 1),
  ]);
  await selectInTree(page, 'Hàng');
  await panel(page).getByRole('button', { name: 'Lưu vào Mẫu của tôi…' }).click();
  await dialog(page).getByLabel('Tên mẫu').fill('Hàng mẫu');
  await confirmIn(page, 'Lưu');
  let tpls = (await course(page)).templates;
  expect(tpls).toHaveLength(1);
  expect(tpls[0]).toMatchObject({ name: 'Hàng mẫu', kind: 'block' });
  expect(tpls[0].objects).toHaveLength(3);

  await pickFromSplit(page, 'Block', 'Mẫu của tôi: Hàng mẫu');
  const list = await objs(page);
  expect(list).toHaveLength(6);
  const root = list.find(
    (o) => o.id === (list[3].parent ?? list[3].id) && o.type === 'block' && o.id !== 'o_b',
  );
  expect(root).toMatchObject({ w: 600, h: 200 });
  expect(root.x + root.w / 2).toBe(960);
  expect(list.filter((o) => o.parent === root.id)).toHaveLength(2);
  expect(new Set(list.map((o) => o.id)).size).toBe(6);
  // Mẫu vẫn còn sau khi tải lại trang (lưu trong course).
  await saved(page);
  await page.reload();
  await expect(canvas(page)).toBeVisible();
  expect((await course(page)).templates).toHaveLength(1);

  await page.getByTestId('toolbar').getByRole('button', { name: 'Danh sách Block' }).click();
  await page.getByRole('button', { name: 'Xóa mẫu: Hàng mẫu' }).click();
  await expect(dialog(page)).toContainText('Xóa mẫu "Hàng mẫu"?');
  await confirmIn(page, 'Xóa');
  tpls = (await course(page)).templates;
  expect(tpls).toHaveLength(0);
  expect(await objs(page)).toHaveLength(6); // Block đã chèn không bị ảnh hưởng
});

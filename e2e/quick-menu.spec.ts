// Quick menu (bản 0.6.10, SPEC §8.4.1, docs/QUICK-MENU.md mục 11 G1–G13): thanh nổi theo ngữ cảnh,
// ưu tiên và tràn vào `⋯`, popover, `⋯` và chuột phải chung một menu, Dán kiểu, bàn phím, Esc cấp phần.
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  clickObject,
  createCourse,
  dragScreen,
  objByName,
  objs,
  pickFromSplit,
  rectOf,
  selectInTree,
  state,
  toScreen,
  legacyType,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const qm = (page: Page) => page.getByTestId('quick-menu');
const pop = (page: Page) => page.getByTestId('quick-pop');
const list = (page: Page) => page.getByTestId('quick-menu-list');
const btn = (page: Page, name: string) => qm(page).getByRole('button', { name, exact: true });
const labels = async (page: Page) =>
  (await list(page).locator('.qm-menu__label').allInnerTexts()).map((s) => s.trim());

const text = (name: string, x: number, y: number, extra: Record<string, unknown> = {}) => ({
  name,
  type: 'text',
  text: name,
  x,
  y,
  w: 300,
  h: 80,
  ...extra,
});
const block = (id: string, name: string, x: number, y: number) => ({
  id,
  name,
  type: 'block',
  x,
  y,
  w: 700,
  h: 400,
  clip: false,
  layout: {
    mode: 'flex',
    dir: 'column',
    wrap: false,
    gap: 20,
    padding: 20,
    justify: 'start',
    align: 'start',
  },
});

test('mỗi loại đối tượng có quick menu riêng: tối đa 6 nút + ⋯; không còn thanh cố định', async ({
  page,
}) => {
  await addObjects(page, [
    text('T', 100, 300),
    { name: 'H', type: 'image', x: 500, y: 300, w: 200, h: 200 },
    { name: 'N', type: 'button', text: 'Bấm', x: 800, y: 300, w: 200, h: 80 },
    { name: 'L', type: 'line', x: 100, y: 600, w: 300, h: 10 },
    { name: 'I', type: 'icon', x: 500, y: 600, w: 80, h: 80, config: { icon: 'star' } },
    { name: 'V', type: 'hotspot', x: 800, y: 600, w: 200, h: 120, config: {} },
    block('o_b', 'K', 1100, 300),
  ]);
  await expect(page.getByTestId('quickbar')).toHaveCount(0);
  // Chưa chọn gì: không có quick menu.
  await expect(qm(page)).toHaveCount(0);
  for (const [name, ctx] of [
    ['T', 'text'],
    ['H', 'image'],
    ['N', 'button'],
    ['L', 'line'],
    ['I', 'icon'],
    ['V', 'hotspot'],
    ['K', 'block'],
  ]) {
    await selectInTree(page, name);
    await expect(qm(page)).toHaveAttribute('data-ctx', ctx);
    const n = await qm(page).locator('.qm-btn:not([data-nav])').count();
    expect(n).toBeLessThanOrEqual(7);
    await expect(qm(page).locator('[data-qid="more"]')).toBeVisible();
  }
  // Nhân đôi, Khóa, Xóa không nằm trên thanh (ở `⋯`).
  for (const name of ['Nhân đôi', 'Khóa', 'Xóa']) await expect(btn(page, name)).toHaveCount(0);
});

test('vị trí: nằm trên đối tượng, không che tay nắm; sát mép trên thì lật xuống; ẩn khi kéo và khi Xem trước', async ({
  page,
}) => {
  await addObjects(page, [
    { name: 'Giữa', type: 'image', x: 800, y: 500, w: 200, h: 200 },
    { name: 'Đỉnh', type: 'image', x: 800, y: 0, w: 200, h: 200 },
  ]);
  await selectInTree(page, 'Giữa');
  const bar = (await qm(page).boundingBox())!;
  const rot = (await page.getByTestId('handle-rotate').boundingBox())!;
  expect(bar.y + bar.height).toBeLessThanOrEqual(rot.y + 1);
  await expect(qm(page)).toHaveAttribute('data-side', 'top');

  // Sát mép trên khung: còn chỗ ở vùng đệm phía trên khung thì vẫn nằm trên; luôn nằm trong vùng soạn.
  await selectInTree(page, 'Đỉnh');
  const wrap = (await page.locator('.stage-wrap').boundingBox())!;
  const bar2 = (await qm(page).boundingBox())!;
  expect(bar2.y).toBeGreaterThanOrEqual(wrap.y);
  expect(bar2.y + bar2.height).toBeLessThanOrEqual(wrap.y + wrap.height);

  // Kéo: thanh ẩn; thả: hiện lại.
  const r = await rectOf(page, 'Giữa');
  const from = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  await selectInTree(page, 'Giữa');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 30, { steps: 5 });
  await expect(qm(page)).toHaveCount(0);
  await page.mouse.up();
  await expect(qm(page)).toBeVisible();

  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  await expect(qm(page)).toHaveCount(0);
});

test('Text: nháy đúp hiện thanh định dạng chữ (quick menu ẩn); Co khít chữ khớp khung với chữ', async ({
  page,
}) => {
  await addObjects(page, [text('Chào', 200, 300, { h: 400 })]);
  await selectInTree(page, 'Chào');
  await expect(qm(page)).toHaveAttribute('data-ctx', 'text');
  await btn(page, 'Co khít chữ').click();
  expect((await objByName(page, 'Chào')).h).toBeLessThan(200);
  await page.keyboard.press('Control+z');
  expect((await objByName(page, 'Chào')).h).toBe(400);

  await clickObject(page, 'Chào', { double: true });
  await expect(page.getByTestId('text-bar')).toBeVisible();
  await expect(qm(page)).toHaveCount(0);
});

test('Hình: menu theo hình đang hiện (chưa có ảnh / đã có ảnh)', async ({ page }) => {
  await addObjects(page, [
    {
      name: 'Màu',
      type: 'image',
      x: 200,
      y: 300,
      w: 200,
      h: 200,
      img: { items: [{}] },
    },
    {
      name: 'Mẫu',
      type: 'image',
      x: 600,
      y: 300,
      w: 200,
      h: 200,
      img: { items: [{ src: 'asset:x' }] },
    },
  ]);
  await selectInTree(page, 'Màu');
  await expect(btn(page, 'Màu nền')).toBeVisible();
  await expect(btn(page, 'Tải ảnh lên…')).toBeVisible();
  await expect(btn(page, 'Đổi ảnh…')).toHaveCount(0);
  // Chưa có tệp ảnh: chưa có "Chỉnh khung ảnh".
  await expect(btn(page, 'Chỉnh khung ảnh')).toHaveCount(0);
  await selectInTree(page, 'Mẫu');
  await expect(btn(page, 'Đổi ảnh…')).toBeVisible();
  await expect(btn(page, 'Màu nền')).toBeVisible();
  await expect(btn(page, 'Tải ảnh lên…')).toHaveCount(0);
});

test('popover: một popover một lúc; Esc đóng popover trước rồi mới tới chọn', async ({ page }) => {
  await addObjects(page, [{ name: 'H', type: 'image', x: 500, y: 300, w: 300, h: 300 }]);
  await selectInTree(page, 'H');
  await btn(page, 'Màu nền').click();
  await expect(pop(page)).toHaveCount(1);
  await btn(page, 'Tỉ lệ').click();
  await expect(pop(page)).toHaveCount(1);
  await expect(pop(page).getByRole('button', { name: '1:1' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pop(page)).toHaveCount(0);
  expect((await state(page)).sel).toHaveLength(1);
  // Chọn giá trị: áp dụng và đóng popover; hoàn tác được.
  await btn(page, 'Tỉ lệ').click();
  await pop(page).getByRole('button', { name: '1:1' }).click();
  await expect(pop(page)).toHaveCount(0);
  expect((await objByName(page, 'H')).img.ratio).toBe('1:1');
  await btn(page, 'Màu nền').click();
  await pop(page).locator('.qm-sw').first().click();
  expect((await objByName(page, 'H')).style?.fill).toMatch(/^#/);
});

test('con trong Block: một nút "Trong Block" mở popover (lấp đầy, tự do, ra khỏi Block)', async ({
  page,
}) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200),
    text('Con', 0, 0, { parent: 'o_b', order: 0, sizing: { w: 'fixed', h: 'fixed' } }),
  ]);
  await selectInTree(page, 'Con');
  await expect(btn(page, 'Trong Block')).toBeVisible();
  // Text có 6 nút riêng: tổng vượt 6 nên phần ưu tiên thấp vào `⋯`.
  expect(await qm(page).locator('.qm-btn:not([data-nav])').count()).toBeLessThanOrEqual(7);
  await btn(page, 'Trong Block').click();
  await pop(page).getByRole('button', { name: '↔ Lấp đầy ngang' }).click();
  expect((await objByName(page, 'Con')).sizing.w).toBe('fill');
  await btn(page, 'Trong Block').click();
  await pop(page).getByRole('button', { name: 'Ra khỏi Block' }).click();
  const c = await objByName(page, 'Con');
  expect(c.parent ?? null).toBeNull();
  // Ra khỏi Block giữ đúng chỗ đang hiển thị.
  expect(c.x).toBeGreaterThanOrEqual(200);
});

test('nút thừa vào ⋯; ⋯ và chuột phải mở cùng một menu, chuột phải giữ chọn', async ({ page }) => {
  await addObjects(page, [
    block('o_b', 'Khối', 200, 200),
    text('Con', 0, 0, { parent: 'o_b', order: 0, sizing: { w: 'fixed', h: 'fixed' } }),
    { name: 'H', type: 'image', x: 1100, y: 300, w: 300, h: 300 },
  ]);
  await selectInTree(page, 'Con');
  await qm(page).locator('[data-qid="more"]').click();
  const viaMore = await labels(page);
  // Text: "Căn dọc", "Sửa chữ", "Nền" không thuộc thanh đã chốt nên ở `⋯`.
  expect(viaMore).toContain('Căn dọc');
  for (const name of [
    'Sao chép',
    'Dán kiểu',
    'Nhân đôi',
    'Ẩn lúc bắt đầu',
    'Hiệu ứng vào…',
    'Căn giữa khung (ngang)',
    'Về theme',
    'Khóa',
    'Xóa',
  ])
    expect(viaMore).toContain(name);
  await page.keyboard.press('Escape');
  await expect(list(page)).toHaveCount(0);

  const r = await rectOf(page, 'Con');
  const p = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.click(p.x, p.y, { button: 'right' });
  await expect(list(page)).toBeVisible();
  expect(await labels(page)).toEqual(viaMore);
  const sel = (await state(page)).sel;
  expect(sel).toEqual([(await objByName(page, 'Con')).id]);
  await page.keyboard.press('Escape');

  // Chuột phải vào đối tượng chưa chọn: chọn nó.
  const h = await rectOf(page, 'H');
  const ph = await toScreen(page, h.x + h.w / 2, h.y + h.h / 2);
  await page.mouse.click(ph.x, ph.y, { button: 'right' });
  expect((await state(page)).sel).toEqual([(await objByName(page, 'H')).id]);
  // Ẩn lúc bắt đầu, Căn giữa khung.
  await list(page)
    .getByRole('menuitemcheckbox', { name: /Ẩn lúc bắt đầu/ })
    .click();
  expect((await objByName(page, 'H')).hidden).toBe(true);
  await page.mouse.click(ph.x, ph.y, { button: 'right' });
  await list(page)
    .getByRole('menuitem', { name: /Căn giữa khung \(ngang\)/ })
    .click();
  const frame = await page.evaluate(() => (window as any).__sc.store.getState().course.frame);
  expect((await objByName(page, 'H')).x).toBe((frame.w - 300) / 2);
  // H đã dời (căn giữa): chuột phải vào chỗ mới. Xóa từ menu vẫn qua quy tắc xóa (hoàn tác được).
  const moved = await rectOf(page, 'H');
  const pm = await toScreen(page, moved.x + moved.w / 2, moved.y + moved.h / 2);
  await page.mouse.click(pm.x, pm.y, { button: 'right' });
  await list(page).getByRole('menuitem', { name: /^Xóa/ }).click();
  const dlg = page.getByRole('alertdialog');
  if (await dlg.count()) await dlg.getByRole('button', { name: /Xóa/ }).first().click();
  await expect.poll(async () => (await objs(page)).some((o) => o.name === 'H')).toBe(false);
});

test('chuột phải chỗ trống: Dán, Chọn tất cả, Chèn Text tại điểm bấm', async ({ page }) => {
  const at = await toScreen(page, 700, 500);
  await page.mouse.click(at.x, at.y, { button: 'right' });
  await expect(list(page)).toBeVisible();
  expect(await labels(page)).toEqual([
    'Dán',
    'Chọn tất cả',
    'Chèn Text tại đây',
    'Chèn Hình tại đây',
    'Chèn Block tại đây',
  ]);
  await expect(list(page).getByRole('menuitem', { name: /Dán/ })).toBeDisabled();
  await list(page)
    .getByRole('menuitem', { name: /Chèn Text tại đây/ })
    .click();
  const all = await objs(page);
  expect(all).toHaveLength(1);
  expect(all[0].type).toBe('text');
  expect(Math.abs(all[0].x - 700)).toBeLessThan(400);
});

test('Dán kiểu (Ctrl Alt V): nhận màu, cỡ, viền; giữ chữ, vị trí, kích thước; một bước hoàn tác', async ({
  page,
}) => {
  await addObjects(page, [
    text('A', 100, 200, {
      style: { color: '#FF0000', size: 'XL', borderW: 4 },
      fx: { enter: 'fade' },
    }),
    text('B', 900, 600),
  ]);
  await selectInTree(page, 'A');
  await page.keyboard.press('Control+c');
  await selectInTree(page, 'B');
  await page.keyboard.press('Control+Alt+v');
  let b = await objByName(page, 'B');
  expect(b.style).toEqual({ color: '#FF0000', size: 'XL', borderW: 4 });
  expect(b.fx).toEqual({ enter: 'fade' });
  expect(b).toMatchObject({ text: 'B', x: 900, y: 600, w: 300, h: 80 });
  expect(await objs(page)).toHaveLength(2);
  await page.keyboard.press('Control+z');
  b = await objByName(page, 'B');
  expect(b.style).toBeUndefined();
  // Cũng có trong menu `⋯`.
  await qm(page).locator('[data-qid="more"]').click();
  await list(page)
    .getByRole('menuitem', { name: /Dán kiểu/ })
    .click();
  expect((await objByName(page, 'B')).style?.color).toBe('#FF0000');
});

test('chọn nhiều: cùng loại có nút chung của loại; khác loại chỉ nút dàn trang', async ({
  page,
}) => {
  await legacyType(page);
  await addObjects(page, [
    text('T1', 100, 200),
    text('T2', 100, 500),
    { name: 'H', type: 'image', x: 900, y: 300, w: 200, h: 200 },
  ]);
  await selectInTree(page, 'T1');
  await selectInTree(page, 'T2', true);
  await expect(qm(page)).toHaveAttribute('data-ctx', 'multi-text');
  // Đợt dùng thử B3 / B4: thanh của nhiều đối tượng = Căn, Nhóm, Đồng dạng, Đồng cỡ, Gói vào Block;
  // nút riêng của loại (Cỡ chữ, Màu chữ…) nằm trong ⋯.
  for (const name of ['Căn và chia đều', 'Nhóm lại', 'Đồng dạng', 'Đồng cỡ', 'Gói vào Block'])
    await expect(btn(page, name)).toBeVisible();
  await expect(btn(page, 'Màu chữ')).toHaveCount(0);
  await expect(btn(page, 'Sửa chữ')).toHaveCount(0);
  await qm(page).locator('[data-qid="more"]').click();
  const more = await labels(page);
  expect(more).toContain('Cỡ chữ');
  expect(more).toContain('Màu chữ');
  await list(page).getByText('Cỡ chữ', { exact: true }).click();
  await pop(page).getByRole('button', { name: 'XL' }).click();
  for (const n of ['T1', 'T2']) expect((await objByName(page, n)).style?.size).toBe('XL');

  await selectInTree(page, 'H', true);
  await expect(qm(page)).toHaveAttribute('data-ctx', 'multi');
  await expect(btn(page, 'Màu chữ')).toHaveCount(0);
  await expect(btn(page, 'Nhóm lại')).toBeVisible();
  await btn(page, 'Căn và chia đều').click();
  await expect(pop(page).getByRole('button', { name: 'Chia đều ngang' })).toBeVisible();
});

test('B3 / B4: Đồng dạng chép hình dạng, viền, bóng và màu của đối tượng chọn đầu; Đồng cỡ chép cỡ', async ({
  page,
}) => {
  await addObjects(page, [
    {
      name: 'A',
      type: 'image',
      x: 100,
      y: 300,
      w: 300,
      h: 200,
      style: {
        fill: '#FF0000',
        radius: 30,
        borderW: 6,
        borderColor: '#00FF00',
        shadow: 'solid',
        shadowColor: '#0000FF',
      },
    },
    { name: 'B', type: 'image', x: 500, y: 300, w: 200, h: 120, style: { radius: 0 } },
  ]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await btn(page, 'Đồng dạng').click();
  expect((await objByName(page, 'B')).style).toMatchObject({
    fill: '#FF0000',
    radius: 30,
    borderW: 6,
    borderColor: '#00FF00',
    shadow: 'solid',
    shadowColor: '#0000FF',
  });
  // Một bước hoàn tác.
  await page.keyboard.press('Control+z');
  expect((await objByName(page, 'B')).style).toEqual({ radius: 0 });
  await btn(page, 'Đồng cỡ').click();
  expect(await objByName(page, 'B')).toMatchObject({ w: 300, h: 200 });
});

test('nhóm: Bỏ nhóm, Đổi tên, Vào trong', async ({ page }) => {
  await addObjects(page, [
    { name: 'A', type: 'image', x: 100, y: 300, w: 200, h: 200, group: 'g1' },
    { name: 'B', type: 'image', x: 400, y: 300, w: 200, h: 200, group: 'g1' },
  ]);
  await clickObject(page, 'A');
  await expect(qm(page)).toHaveAttribute('data-ctx', 'group');
  // Đợt dùng thử B3: thanh của nhóm = Căn, Bỏ nhóm, Đồng dạng, Đồng cỡ, Gói vào Block; còn lại ở ⋯.
  for (const name of ['Căn và chia đều', 'Bỏ nhóm', 'Đồng dạng', 'Đồng cỡ', 'Gói vào Block'])
    await expect(btn(page, name)).toBeVisible();
  await qm(page).locator('[data-qid="more"]').click();
  await list(page).getByText('Vào trong', { exact: true }).click();
  expect((await state(page)).sel).toHaveLength(1);
  await clickObject(page, 'B');
  await page.keyboard.press('Escape');
  await expect(qm(page)).toHaveAttribute('data-ctx', 'group');
  await btn(page, 'Bỏ nhóm').click();
  expect((await objs(page)).every((o) => !o.group)).toBe(true);
});

test('đối tượng khóa: chỉ "Mở khóa" và ⋯', async ({ page }) => {
  await addObjects(page, [
    { name: 'H', type: 'image', x: 500, y: 300, w: 200, h: 200, locked: true },
  ]);
  await selectInTree(page, 'H');
  await expect(qm(page)).toHaveAttribute('data-ctx', 'locked');
  await expect(qm(page).locator('.qm-btn')).toHaveCount(2);
  await btn(page, 'Mở khóa').click();
  expect((await objByName(page, 'H')).locked).toBe(false);
});

test('bàn phím: Shift F10 mở menu; F6 vào thanh, mũi tên đổi nút, Esc về màn thao tác', async ({
  page,
}) => {
  await addObjects(page, [{ name: 'H', type: 'image', x: 500, y: 300, w: 300, h: 300 }]);
  await selectInTree(page, 'H');
  // Tiêu điểm rời hàng của cây (phím tắt của trình soạn chạy ở cửa sổ).
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await page.keyboard.press('Shift+F10');
  await expect(list(page)).toBeVisible();
  await expect(list(page).locator('[role^="menuitem"]').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(list(page).locator('[role^="menuitem"]').nth(1)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(list(page)).toHaveCount(0);

  await page.keyboard.press('F6');
  // Nút ‹ Hình trước bị mờ khi đang ở Hình 1: tiêu điểm vào nút đầu còn dùng được.
  const live = qm(page).locator('.qm-btn:not(:disabled)');
  await expect(live.first()).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(live.nth(1)).toBeFocused();
  // Enter bấm nút đang có tiêu điểm (không bị phím tắt "sửa chữ" chặn).
  await page.keyboard.press('Enter');
  await expect(pop(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(pop(page)).toHaveCount(0);
  await qm(page).locator('.qm-btn').first().focus();
  await page.keyboard.press('Escape');
  await expect(qm(page).locator('.qm-btn').first()).not.toBeFocused();
  expect((await state(page)).sel).toHaveLength(1);
});

test('Quiz Card nhiều câu: menu theo câu đang hiện; Chấm là một popover; Esc ở phần chỉ thoát phần', async ({
  page,
}) => {
  const OPTS = [
    { id: 'a', text: 'cat', img: null, emoji: null },
    { id: 'b', text: 'dog', img: null, emoji: null },
  ];
  await addObjects(page, [
    {
      id: 'qz',
      type: 'quizCard',
      name: 'Quiz',
      x: 360,
      y: 60,
      w: 1200,
      h: 900,
      quiz: {
        form: 'choice',
        preset: 'choice-abcd',
        layout: 'column',
        scale: 1.5,
        parts: { chip: true, num: true, score: true, q: true, opts: true, check: true },
        text: { chip: 'Quiz' },
        questions: [
          { id: 'q1', prompt: 'Câu 1', points: 1, kind: 'one', options: OPTS, answer: ['a'] },
          { id: 'q2', prompt: 'Câu 2', points: 1, kind: 'one', options: OPTS, answer: ['b'] },
        ],
        tries: 2,
        exam: false,
        passPct: 80,
        shuffle: false,
        feedback: { mode: 'bar', sound: true, confetti: true },
        look: {},
      },
    },
  ]);
  await selectInTree(page, 'Quiz');
  await expect(qm(page)).toHaveAttribute('data-ctx', 'quiz');
  await expect(btn(page, 'Câu 1 / 2')).toBeVisible();
  await btn(page, '+ Đáp án').click();
  const q = () => page.evaluate(() => (window as any).__sc.store.layer.objects[0].quiz);
  expect((await q()).questions[0].options).toHaveLength(3);
  expect((await q()).questions[1].options).toHaveLength(2);
  // Sang câu 2: nút áp cho câu 2.
  await page.evaluate(() => (window as any).__sc.store.ui({ shown: { qz: 1 } }));
  await expect(btn(page, 'Câu 2 / 2')).toBeVisible();
  await btn(page, '+ Đáp án').click();
  expect((await q()).questions[1].options).toHaveLength(3);
  // Chấm: một popover gồm lượt thử, xáo đáp án.
  await btn(page, 'Chấm').click();
  await expect(pop(page).getByLabel('Xáo đáp án')).toBeVisible();
  await page.keyboard.press('Escape');

  // Bấm một phần (câu hỏi): menu của phần; Esc chỉ thoát phần; breadcrumb có cấp phần.
  await canvas(page).locator('[data-oid="qz"] [data-part="q"]').first().click();
  await expect(qm(page)).toHaveAttribute('data-ctx', 'card-part');
  // Phần thuộc câu: cấp Câu n (SPEC §8.5.1).
  await expect(page.getByTestId('breadcrumb')).toContainText('Câu 2');
  await page.keyboard.press('Escape');
  expect((await state(page)).sel).toEqual(['qz']);
  await expect(qm(page)).toHaveAttribute('data-ctx', 'quiz');
  await page.keyboard.press('Escape');
  expect((await state(page)).sel).toEqual([]);
});

test('Quiz đối tượng: chọn một đáp án thì có Đúng / Sai, + Thêm đáp án, ← Quiz', async ({
  page,
}) => {
  await pickFromSplit(page, 'Quiz', 'Chọn một');
  const id = (await state(page)).sel[0];
  await expect(qm(page)).toHaveAttribute('data-ctx', 'quiz-obj');
  await canvas(page).locator(`[data-oid="${id}"] [data-opt="1"]`).click();
  await expect(qm(page)).toHaveAttribute('data-ctx', 'quiz-answer');
  await qm(page).getByRole('button', { name: 'Đặt là đáp án đúng' }).click();
  const cfg = () => page.evaluate(() => (window as any).__sc.store.layer.objects[0].config);
  expect((await cfg()).answer).toEqual([1]);
  await btn(page, '+ Thêm đáp án').click();
  expect((await cfg()).options).toHaveLength(4);
  await page.keyboard.press('Escape');
  await expect(qm(page)).toHaveAttribute('data-ctx', 'quiz-obj');
  expect((await state(page)).sel).toEqual([id]);
});

test('Hotspot là vùng của Quiz vùng bấm: đặt vùng đúng ngay trên quick menu', async ({ page }) => {
  await addObjects(page, [
    { id: 'o_hs', name: 'Vùng', type: 'hotspot', x: 300, y: 600, w: 200, h: 150, config: {} },
    {
      id: 'o_hq',
      name: 'QV',
      type: 'hotspotQuiz',
      x: 200,
      y: 100,
      w: 720,
      h: 170,
      config: { zones: ['o_hs'], correct: [], tries: 2, points: 1, prompt: 'Bấm vào vùng đúng' },
    },
  ]);
  await selectInTree(page, 'Vùng');
  await btn(page, 'Đặt là vùng đúng').click();
  const qv = await objByName(page, 'QV');
  expect(qv.config.correct).toEqual(['o_hs']);
  await expect(btn(page, 'Vùng đúng ✓')).toHaveAttribute('aria-pressed', 'true');
});

test('chèn từ thanh công cụ rồi kéo thả: quick menu đi theo đối tượng', async ({ page }) => {
  await addObjects(page, [{ name: 'H', type: 'image', x: 300, y: 400, w: 200, h: 200 }]);
  await selectInTree(page, 'H');
  const b1 = (await qm(page).boundingBox())!;
  const r = await rectOf(page, 'H');
  await dragScreen(
    page,
    await toScreen(page, r.x + 100, r.y + 100),
    await toScreen(page, r.x + 600, r.y + 100),
  );
  const b2 = (await qm(page).boundingBox())!;
  expect(b2.x).toBeGreaterThan(b1.x + 50);
});

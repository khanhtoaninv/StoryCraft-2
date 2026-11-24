// Mốc 2 · Thanh bên và màn thao tác cơ bản (KE-HOACH-DUNG.md).
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  clickEmpty,
  clickObject,
  confirmIn,
  course,
  createCourse,
  dialog,
  dragObjectBy,
  dragScreen,
  editCourse,
  objByName,
  objs,
  pickFromSplit,
  rectOf,
  selectInTree,
  slide,
  state,
  toScreen,
  tool,
  trash,
  legacyType,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const near = (a: number, b: number, tol = 3) =>
  expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(tol);
const box = (name: string, x: number, y: number, w = 100, h = 100) => ({ name, x, y, w, h });
const panel = (page: Page) => page.getByTestId('panel');
const handle = async (page: Page, id: string) => {
  const b = (await page.getByTestId(`handle-${id}`).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

test('một slide có đủ 7 loại đối tượng, mỗi loại có Panel riêng', async ({ page }) => {
  await legacyType(page);
  await tool(page, 'Text').click();
  await tool(page, 'Hình').click();
  await tool(page, 'Nút').click();
  await tool(page, 'Hotspot').click();
  await pickFromSplit(page, 'Hình', 'Line');
  await pickFromSplit(page, 'Nút', 'Icon');
  await pickFromSplit(page, 'Hình', 'Nền');
  const list = await objs(page);
  expect(list.map((o) => o.type).sort()).toEqual([
    'backdrop',
    'button',
    'hotspot',
    'icon',
    'image',
    'line',
    'text',
  ]);
  for (const t of ['text', 'image', 'button', 'hotspot', 'line', 'icon', 'backdrop']) {
    await expect(canvas(page).locator(`[data-type="${t}"]`)).toHaveCount(1);
  }
  const fields: Record<string, string> = {
    Text: 'Cỡ chữ',
    Hình: 'Dạng hình',
    Nút: 'Màu chữ',
    Hotspot: 'Dạng vùng bấm',
    Line: 'Độ dày',
    Icon: 'Biểu tượng',
    Nền: 'Màu',
  };
  for (const [name, field] of Object.entries(fields)) {
    await selectInTree(page, name);
    await expect(page.getByTestId('panel-head')).toContainText(name);
    await expect(panel(page).getByLabel(field, { exact: true }).first()).toBeVisible();
  }
  // Thuộc tính không áp dụng thì không hiện.
  await selectInTree(page, 'Hotspot');
  await expect(panel(page).getByLabel('Cỡ chữ', { exact: true })).toHaveCount(0);
});

test('chèn đối tượng mới nằm giữa khung và được chọn', async ({ page }) => {
  await tool(page, 'Nút').click();
  const [o] = await objs(page);
  expect(o.x + o.w / 2).toBe(960);
  expect(o.y + o.h / 2).toBe(540);
  expect((await state(page)).sel).toEqual([o.id]);
  await expect(page.getByTestId('sel-box')).toHaveCount(1);
});

test('kéo dời đối tượng; một lần kéo là một bước hoàn tác', async ({ page }) => {
  await addObjects(page, [box('A', 100, 100, 200, 150)]);
  await dragObjectBy(page, 'A', 300, 200);
  const a = await objByName(page, 'A');
  near(a.x, 400);
  near(a.y, 300);
  await page.keyboard.press('Control+z');
  expect(await objByName(page, 'A')).toMatchObject({ x: 100, y: 100 });
});

test('đổi cỡ bằng tay nắm; Shift giữ tỉ lệ', async ({ page }) => {
  await addObjects(page, [box('A', 300, 300, 200, 100)]);
  await clickObject(page, 'A');
  const se = await handle(page, 'se');
  const to = await toScreen(page, 600, 450);
  await dragScreen(page, se, to);
  let a = await objByName(page, 'A');
  // Đồng bộ 10: kéo góc giữ tỉ lệ (200 × 100 = 2 : 1), kéo cạnh thì tự do.
  near(a.w / a.h, 2, 0.05);
  expect(a.w).toBeGreaterThan(250);
  expect([a.x, a.y]).toEqual([300, 300]);

  // Kéo tay nắm trái: mép phải đứng yên.
  const right = a.x + a.w;
  const w = await handle(page, 'w');
  await dragScreen(page, w, {
    x: w.x - (await toScreen(page, 100, 0)).x + (await toScreen(page, 0, 0)).x,
    y: w.y,
  });
  a = await objByName(page, 'A');
  near(a.x, 200);
  near(a.x + a.w, right);

  await page.keyboard.down('Shift');
  const se2 = await handle(page, 'se');
  const k = (await toScreen(page, 200, 0)).x - (await toScreen(page, 0, 0)).x;
  await dragScreen(page, se2, { x: se2.x + k, y: se2.y + 5 });
  await page.keyboard.up('Shift');
  const b = await objByName(page, 'A');
  near(b.w / b.h, a.w / a.h, 0.05);
  expect(b.w).toBeGreaterThan(a.w + 100);
});

test('xoay bằng tay nắm xoay; Shift bắt bước 15°', async ({ page }) => {
  await addObjects(page, [box('A', 500, 400, 200, 100)]);
  await clickObject(page, 'A');
  const c = await toScreen(page, 600, 450);
  await dragScreen(page, await handle(page, 'rotate'), { x: c.x + 200, y: c.y });
  near((await objByName(page, 'A')).rot, 90, 2);
  await page.keyboard.down('Shift');
  await dragScreen(page, await handle(page, 'rotate'), { x: c.x + 200, y: c.y + 190 });
  await page.keyboard.up('Shift');
  expect((await objByName(page, 'A')).rot % 15).toBe(0);
  await page.getByTestId('panel').getByLabel('Góc xoay').fill('30');
  await page.keyboard.press('Enter');
  expect((await objByName(page, 'A')).rot).toBe(30);
});

test('bắt dính vào mép đối tượng khác và tâm khung, có vạch hướng dẫn', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), box('B', 600, 700)]);
  await dragObjectBy(page, 'B', -397, 0, {
    before: async () => expect(page.getByTestId('snap-guide').first()).toBeVisible(),
  });
  expect(await objByName(page, 'B')).toMatchObject({ x: 200, y: 700 });
  await expect(page.getByTestId('snap-guide')).toHaveCount(0);

  await addObjects(page, [box('C', 1400, 300)]);
  await dragObjectBy(page, 'C', -495, 0);
  expect((await objByName(page, 'C')).x).toBe(910); // tâm C trùng tâm khung (960)
});

test('chọn nhiều: Shift bấm, khung chọn, Ctrl A (bỏ qua đối tượng khóa)', async ({ page }) => {
  await addObjects(page, [
    box('A', 200, 200),
    box('B', 600, 600),
    { ...box('K', 1200, 200), locked: true },
  ]);
  await clickObject(page, 'A');
  await clickObject(page, 'B', { modifiers: ['Shift'] });
  expect((await state(page)).sel).toHaveLength(2);
  await expect(page.getByTestId('sel-count')).toHaveText('2 đối tượng');
  await clickObject(page, 'B', { modifiers: ['Shift'] });
  expect((await state(page)).sel).toHaveLength(1);

  await clickEmpty(page);
  expect((await state(page)).sel).toHaveLength(0);
  await dragScreen(page, await toScreen(page, 100, 100), await toScreen(page, 800, 800));
  expect((await state(page)).sel).toHaveLength(2);

  await clickEmpty(page);
  await page.keyboard.press('Control+a');
  const names = (await objs(page)).filter((o) => o.locked !== true).map((o) => o.id);
  expect((await state(page)).sel.sort()).toEqual(names.sort());
});

test('sửa chung thuộc tính khi chọn nhiều; giá trị khác nhau hiện "—"', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), box('B', 600, 600)]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await expect(panel(page).getByLabel('X', { exact: true })).toHaveValue('—');
  await expect(panel(page).getByLabel('W', { exact: true })).toHaveValue('100');
  await panel(page).getByLabel('Y', { exact: true }).fill('333');
  await page.keyboard.press('Enter');
  expect((await objs(page)).map((o) => o.y)).toEqual([333, 333]);
});

test('Ctrl C / V / D / X chạy đúng', async ({ page }) => {
  await addObjects(page, [box('A', 300, 300)]);
  await clickObject(page, 'A');
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  await expect.poll(async () => (await objs(page)).length).toBe(2);
  // Chờ vị trí ổn định (không đọc một lần): khi cả bộ chạy song song, dán / nhân bản có thể chậm một nhịp.
  await expect
    .poll(async () => (await objs(page))[1], { message: 'bản dán' })
    .toMatchObject({ x: 320, y: 320, name: 'A' });
  const list = await objs(page);
  expect(list[1].id).not.toBe(list[0].id);
  await expect.poll(async () => (await state(page)).sel).toEqual([list[1].id]);

  await page.keyboard.press('Control+d');
  await expect.poll(async () => (await objs(page)).length).toBe(3);
  await expect
    .poll(async () => (await objs(page))[2], { message: 'bản nhân' })
    .toMatchObject({ x: 340, y: 340 });

  // Cắt: gốc vào Trash, không hỏi; dán lần đầu đúng vị trí cũ.
  await page.keyboard.press('Control+x');
  await expect(dialog(page)).toHaveCount(0);
  expect(await objs(page)).toHaveLength(2);
  expect(await trash(page)).toHaveLength(1);
  await page.keyboard.press('Control+v');
  await expect.poll(async () => (await objs(page)).length).toBe(3);
  await expect.poll(async () => (await objs(page))[2]).toMatchObject({ x: 340, y: 340 });
});

test('cắt rồi dán sang slide khác giữ đúng vị trí', async ({ page }) => {
  await addObjects(page, [box('A', 450, 250)]);
  await clickObject(page, 'A');
  await page.keyboard.press('Control+x');
  await page.getByTestId('scene').first().locator('.sb-row--scene').hover();
  await page.getByRole('button', { name: 'Thêm slide vào scene' }).click();
  await expect(page.getByTestId('slide-row')).toHaveCount(2);
  await page.keyboard.press('Control+v');
  await expect.poll(async () => (await objs(page)).length).toBe(1);
  expect((await objs(page))[0]).toMatchObject({ x: 450, y: 250, name: 'A' });
});

test('Ctrl G nhóm, bấm một chọn cả nhóm, bấm đúp vào trong, Esc ra, Ctrl Shift G bỏ nhóm', async ({
  page,
}) => {
  await addObjects(page, [box('A', 200, 200), box('B', 500, 200), box('C', 900, 700)]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await page.keyboard.press('Control+g');
  const [a, b, c] = await objs(page);
  expect(a.group).toBeTruthy();
  expect(b.group).toBe(a.group);
  expect(c.group ?? null).toBeNull();
  await expect(page.getByTestId('obj-tree')).toContainText('Nhóm · 2 đối tượng');

  await clickEmpty(page);
  await clickObject(page, 'A');
  expect((await state(page)).sel.sort()).toEqual([a.id, b.id].sort());
  await expect(page.getByTestId('sel-count')).toHaveText('Nhóm · 2 đối tượng');

  // Kéo một đối tượng trong nhóm thì cả nhóm đi theo.
  await dragObjectBy(page, 'A', 0, 200);
  near((await objByName(page, 'A')).y, 400);
  near((await objByName(page, 'B')).y, 400);

  await clickObject(page, 'B', { double: true });
  expect((await state(page)).sel).toEqual([b.id]);
  await page.keyboard.press('Escape');
  expect((await state(page)).sel.sort()).toEqual([a.id, b.id].sort());
  await page.keyboard.press('Control+Shift+g');
  expect((await objs(page)).every((o) => !o.group)).toBe(true);
});

test('mũi tên dời 1, Shift 10; các lần dời liên tiếp gộp thành một bước hoàn tác', async ({
  page,
}) => {
  await addObjects(page, [box('A', 300, 300)]);
  await clickObject(page, 'A');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Shift+ArrowUp');
  expect(await objByName(page, 'A')).toMatchObject({ x: 292, y: 291 });
  await page.keyboard.press('Control+z');
  expect(await objByName(page, 'A')).toMatchObject({ x: 300, y: 300 });
});

test('Esc bỏ chọn; phím tắt không chạy khi đang gõ trong ô nhập', async ({ page }) => {
  await addObjects(page, [box('A', 300, 300)]);
  await clickObject(page, 'A');
  const name = panel(page).getByLabel('Tên đối tượng');
  await name.click();
  await page.keyboard.press('Delete');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('ArrowRight');
  await expect(dialog(page)).toHaveCount(0);
  expect(await objByName(page, 'A')).toMatchObject({ x: 300 });
  await name.fill('Hình mèo');
  await page.keyboard.press('Enter');
  expect((await objs(page))[0].name).toBe('Hình mèo');
  await clickObject(page, 'Hình mèo');
  await page.keyboard.press('Escape');
  expect((await state(page)).sel).toEqual([]);
});

test('xóa đối tượng hỏi xác nhận; "Không nhắc lại" có hiệu lực trong phiên', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), box('B', 500, 200), box('C', 800, 200)]);
  await clickObject(page, 'A');
  await page.keyboard.press('Delete');
  await expect(dialog(page)).toContainText('Xóa "A"?');
  await expect(dialog(page)).toContainText('Trash');
  await expect(dialog(page).getByLabel('Không nhắc lại')).toBeEnabled();
  await confirmIn(page, 'Thôi');
  expect(await objs(page)).toHaveLength(3);

  await page.keyboard.press('Delete');
  await confirmIn(page, 'Xóa');
  expect((await objs(page)).map((o) => o.name)).toEqual(['B', 'C']);
  expect((await trash(page)).map((o) => o.name)).toEqual(['A']);

  await clickObject(page, 'B');
  await page.keyboard.press('Backspace');
  await dialog(page).getByLabel('Không nhắc lại').check();
  await confirmIn(page, 'Xóa');

  await clickObject(page, 'C');
  await page.keyboard.press('Delete');
  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(async () => (await objs(page)).length).toBe(0);
  expect(await trash(page)).toHaveLength(3);
});

test('xóa kéo theo hậu quả thì vẫn hỏi, liệt kê hậu quả, ô tick bị vô hiệu', async ({ page }) => {
  await addObjects(page, [box('Thường', 200, 200), { ...box('Chủ', 600, 200), id: 'o_owner' }]);
  await editCourse(
    page,
    `const sl = d.scenes[0].slides[0];
     sl.layers.push({ id: 'ly_owned', name: 'Gợi ý', base: false, kind: 'normal', owner: 'o_owner', objects: [] });
     sl.triggers.push({ id: 't_owned', event: 'click', source: 'o_owner', action: 'showLayer', target: 'ly_owned' });`,
  );
  // Tick "Không nhắc lại" trước bằng một lần xóa thường.
  await clickObject(page, 'Thường');
  await page.keyboard.press('Delete');
  await dialog(page).getByLabel('Không nhắc lại').check();
  await confirmIn(page, 'Xóa');

  await clickObject(page, 'Chủ');
  await page.keyboard.press('Delete');
  await expect(dialog(page)).toContainText('Layer "Gợi ý" sẽ mất');
  await expect(dialog(page)).toContainText('1 trigger');
  await expect(dialog(page).getByLabel('Không nhắc lại')).toBeDisabled();
  await confirmIn(page, 'Xóa');
  const sl = await slide(page);
  expect(sl.layers.map((l: { id: string }) => l.id)).not.toContain('ly_owned');
  expect(sl.triggers).toHaveLength(0);
  // Hoàn tác trả lại cả layer và trigger.
  await page.keyboard.press('Control+z');
  const back = await slide(page);
  expect(back.layers.map((l: { id: string }) => l.id)).toContain('ly_owned');
  expect(back.triggers).toHaveLength(1);
});

test('Trash khôi phục về layer cũ; layer cũ đã mất thì về layer đang chọn; "Xóa hẳn" luôn hỏi', async ({
  page,
}) => {
  await addObjects(page, [box('A', 200, 200)]);
  await clickObject(page, 'A');
  await page.keyboard.press('Delete');
  await dialog(page).getByLabel('Không nhắc lại').check();
  await confirmIn(page, 'Xóa');
  await expect(page.getByTestId('trash-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Khôi phục A' }).click();
  expect(await objByName(page, 'A')).toMatchObject({ x: 200, y: 200 });
  expect((await objByName(page, 'A')).trashLayer).toBeUndefined();
  expect(await trash(page)).toHaveLength(0);

  // Layer cũ đã mất.
  await page.getByRole('button', { name: 'Thêm layer' }).click();
  const sub = (await state(page)).layerId;
  await addObjects(page, [box('Trên layer phụ', 400, 400)]);
  await clickObject(page, 'Trên layer phụ');
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await trash(page)).length).toBe(1);
  await page
    .locator(`[data-layer-row="${sub}"]`)
    .getByRole('button', { name: 'Xóa layer' })
    .click();
  await expect(dialog(page)).toContainText('Xóa layer');
  await confirmIn(page, 'Xóa');
  expect((await slide(page)).layers).toHaveLength(1);
  await page.getByRole('button', { name: 'Khôi phục Trên layer phụ' }).click();
  expect((await objs(page)).map((o) => o.name)).toEqual(['A', 'Trên layer phụ']);

  // Xóa hẳn luôn hỏi, kể cả khi đã tick "Không nhắc lại".
  await clickObject(page, 'A');
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await trash(page)).length).toBe(1);
  await page.getByRole('button', { name: 'Xóa hẳn A' }).click();
  await expect(dialog(page)).toContainText('Xóa hẳn "A"?');
  await confirmIn(page, 'Thôi');
  expect(await trash(page)).toHaveLength(1);
  await page.getByRole('button', { name: 'Xóa hẳn A' }).click();
  await confirmIn(page, 'Xóa hẳn');
  expect(await trash(page)).toHaveLength(0);
});

test('thêm / nhân đôi / xóa scene, slide, layer; xóa luôn hỏi', async ({ page }) => {
  await page.getByRole('button', { name: 'Thêm scene' }).click();
  expect((await course(page)).scenes).toHaveLength(2);
  const scene1 = page.getByTestId('scene').first();
  await scene1.locator('.sb-row--scene').hover();
  await scene1.getByRole('button', { name: 'Thêm slide vào scene' }).click();
  expect((await course(page)).scenes[0].slides).toHaveLength(2);

  const row = page.getByTestId('slide-row').first();
  await row.hover();
  await row.getByRole('button', { name: 'Nhân đôi slide' }).click();
  expect((await course(page)).scenes[0].slides).toHaveLength(3);

  const cur = page.locator('[data-testid="slide-row"][aria-selected="true"]');
  await cur.hover();
  await cur.getByRole('button', { name: 'Xóa slide' }).click();
  await expect(dialog(page)).toContainText('Xóa slide');
  await confirmIn(page, 'Thôi');
  expect((await course(page)).scenes[0].slides).toHaveLength(3);
  await cur.hover();
  await cur.getByRole('button', { name: 'Xóa slide' }).click();
  await confirmIn(page, 'Xóa');
  expect((await course(page)).scenes[0].slides).toHaveLength(2);

  const scene2 = page.getByTestId('scene').nth(1);
  await scene2.locator('.sb-row--scene').hover();
  await scene2.getByRole('button', { name: 'Xóa scene' }).click();
  await expect(dialog(page)).toContainText('Xóa scene');
  await confirmIn(page, 'Xóa');
  expect((await course(page)).scenes).toHaveLength(1);

  await page.getByRole('button', { name: 'Thêm layer' }).click();
  await page.getByRole('button', { name: 'Nhân đôi layer' }).first().click();
  expect((await slide(page)).layers).toHaveLength(3);
  // Layer nền không có nút xóa.
  await expect(
    page.getByTestId('layer-row').last().getByRole('button', { name: 'Xóa layer' }),
  ).toHaveCount(0);
});

test('đổi tên tại chỗ: nhấp đúp, Enter lưu, Esc hủy, F2', async ({ page }) => {
  const row = page.getByTestId('slide-row').first();
  await row.getByText('Slide 1').dblclick();
  await row.getByLabel('Tên').fill('Mở đầu');
  await page.keyboard.press('Enter');
  expect((await slide(page)).name).toBe('Mở đầu');

  await row.getByText('Mở đầu').dblclick();
  await row.getByLabel('Tên').fill('Bỏ đi');
  await page.keyboard.press('Escape');
  expect((await slide(page)).name).toBe('Mở đầu');

  const scene = page.getByTestId('scene').first();
  await scene.getByText('Scene 1').dblclick();
  await scene.getByLabel('Tên').fill('Unit 3');
  await page.keyboard.press('Enter');
  expect((await course(page)).scenes[0].name).toBe('Unit 3');

  const layer = page.getByTestId('layer-row').first();
  await layer.getByText('Base layer').dblclick();
  await layer.getByLabel('Tên').fill('Nền');
  await page.keyboard.press('Enter');
  expect((await slide(page)).layers[0].name).toBe('Nền');

  await addObjects(page, [box('A', 300, 300)]);
  await clickObject(page, 'A');
  await page.keyboard.press('F2');
  await page.getByTestId('obj-tree').getByLabel('Tên').fill('Hình mèo');
  await page.keyboard.press('Enter');
  expect((await objs(page))[0].name).toBe('Hình mèo');
});

test('scene thu gọn / mở; kéo đổi thứ tự slide', async ({ page }) => {
  await page.getByRole('button', { name: 'Thêm scene' }).click();
  // Scene 1 không chứa slide đang mở nên thu gọn được.
  const scene1 = page.getByTestId('scene').first();
  await scene1.getByRole('button', { name: 'Thu gọn scene' }).click();
  await expect(scene1.getByTestId('slide-row')).toHaveCount(0);
  await scene1.getByRole('button', { name: 'Mở scene' }).click();
  await expect(scene1.getByTestId('slide-row')).toHaveCount(1);

  await scene1.getByTestId('slide-row').first().click();
  await scene1.locator('.sb-row--scene').hover();
  await scene1.getByRole('button', { name: 'Thêm slide vào scene' }).click();
  await scene1.locator('.sb-row--scene').hover();
  await scene1.getByRole('button', { name: 'Thêm slide vào scene' }).click();
  const before = (await course(page)).scenes[0].slides.map((s: { id: string }) => s.id);
  expect(before).toHaveLength(3);
  const rows = scene1.getByTestId('slide-row');
  await rows.nth(2).dragTo(rows.nth(0));
  const after = (await course(page)).scenes[0].slides.map((s: { id: string }) => s.id);
  expect(after).toEqual([before[2], before[0], before[1]]);
});

test('nút Khóa / Xóa nằm trên từng đối tượng ở cây Layer; layer không còn mắt và khóa', async ({
  page,
}) => {
  await addObjects(page, [box('A', 300, 300)]);
  const row = page.getByTestId('obj-row').filter({ hasText: /^A$/ });
  // Layer không còn nút mắt / khóa.
  await expect(page.getByRole('button', { name: /layer khi soạn/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Khóa layer' })).toHaveCount(0);

  await row.getByRole('button', { name: 'Khóa A' }).click();
  expect((await objByName(page, 'A')).locked).toBe(true);
  await dragObjectBy(page, 'A', 200, 100);
  expect(await objByName(page, 'A')).toMatchObject({ x: 300, y: 300 });
  await row.getByRole('button', { name: 'Mở khóa A' }).click();
  expect((await objByName(page, 'A')).locked).toBe(false);

  // Xóa từ hàng: hỏi theo quy tắc chung, rồi vào Trash.
  await row.getByRole('button', { name: 'Xóa A' }).click();
  await expect(dialog(page)).toContainText('Xóa "A"?');
  await confirmIn(page, 'Xóa');
  expect(await objs(page)).toHaveLength(0);
  expect(await trash(page)).toHaveLength(1);
});

test('đối tượng khóa không kéo được', async ({ page }) => {
  await addObjects(page, [{ ...box('K', 300, 300), locked: true }]);
  await dragObjectBy(page, 'K', 200, 100);
  expect(await objByName(page, 'K')).toMatchObject({ x: 300, y: 300 });
});

test('sửa chữ tại chỗ: bấm đúp, gõ, Esc để xong', async ({ page }) => {
  await tool(page, 'Text').click();
  await clickObject(page, 'Text', { double: true });
  expect((await state(page)).editing).toBeTruthy();
  await page.keyboard.type('Xin chào');
  await page.keyboard.press('Escape');
  expect((await state(page)).editing).toBeNull();
  expect((await objByName(page, 'Text')).text).toBe('Xin chào');
  // Enter cũng vào sửa chữ của đối tượng đang chọn.
  await clickObject(page, 'Text');
  await page.keyboard.press('Enter');
  expect((await state(page)).editing).toBeTruthy();
});

test('Panel: ô số sửa bằng gõ, mũi tên và kéo nhãn', async ({ page }) => {
  await addObjects(page, [box('A', 300, 300)]);
  await clickObject(page, 'A');
  const x = panel(page).getByLabel('X', { exact: true });
  await x.fill('321');
  await page.keyboard.press('Enter');
  expect((await objByName(page, 'A')).x).toBe(321);
  await x.focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Shift+ArrowUp');
  expect((await objByName(page, 'A')).x).toBe(332);
  const label = (await panel(page).locator('[data-scrub="Y"]').boundingBox())!;
  await dragScreen(page, { x: label.x + 4, y: label.y + 6 }, { x: label.x + 44, y: label.y + 6 });
  expect((await objByName(page, 'A')).y).toBe(340);
});

test('thanh công cụ: căn, chia đều (từ 3 đối tượng), thứ tự', async ({ page }) => {
  await addObjects(page, [box('A', 100, 100), box('B', 400, 300), box('C', 1000, 500)]);
  const tb = page.getByTestId('toolbar');
  await expect(tb.getByRole('button', { name: 'Chia đều ngang' })).toBeDisabled();
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await expect(tb.getByRole('button', { name: 'Chia đều ngang' })).toBeDisabled();
  await selectInTree(page, 'C', true);
  await tb.getByRole('button', { name: 'Chia đều ngang' }).click();
  expect((await objByName(page, 'B')).x).toBe(550);
  await tb.getByRole('button', { name: 'Căn trên' }).click();
  expect((await objs(page)).map((o) => o.y)).toEqual([100, 100, 100]);
  await tb.getByRole('button', { name: 'Căn trái' }).click();
  expect((await objs(page)).map((o) => o.x)).toEqual([100, 100, 100]);

  await selectInTree(page, 'A');
  await tb.getByRole('button', { name: 'Đưa lên một bậc' }).click();
  expect((await objs(page)).map((o) => o.name)).toEqual(['B', 'A', 'C']);
  // Một đối tượng: căn theo khung.
  await tb.getByRole('button', { name: 'Căn giữa ngang' }).click();
  expect((await objByName(page, 'A')).x).toBe(910);
});

test('breadcrumb đúng cấp chọn', async ({ page }) => {
  await addObjects(page, [box('A', 300, 300)]);
  await expect(page.getByTestId('breadcrumb')).toHaveText(/Slide 1\s*›\s*Base layer/);
  await clickObject(page, 'A');
  await expect(page.getByTestId('breadcrumb')).toHaveText(/Slide 1\s*›\s*Base layer\s*›\s*A/);
  await page.getByTestId('breadcrumb').getByRole('button', { name: 'Base layer' }).click();
  expect((await state(page)).sel).toEqual([]);
});

test('rectOf khớp dữ liệu với đối tượng đặt thẳng trên layer', async ({ page }) => {
  await addObjects(page, [box('A', 123, 234, 321, 111)]);
  expect(await rectOf(page, 'A')).toEqual({ x: 123, y: 234, w: 321, h: 111 });
});

// Bổ sung mốc 2 và 4: các việc trong SPEC §3, §8.4, §8.5, §7.3 chưa làm ở đợt đầu.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  clickEmpty,
  clickObject,
  confirmIn,
  course,
  courseMenu,
  createCourse,
  dialog,
  dragObjectBy,
  dragScreen,
  objByName,
  objEl,
  objs,
  pickFromSplit,
  rectOf,
  saved,
  selectInTree,
  slide,
  state,
  toScreen,
  tool,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const near = (a: number, b: number, tol = 3) =>
  expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(tol);
const box = (name: string, x: number, y: number, w = 100, h = 100) => ({ name, x, y, w, h });
const textObj = (name: string, text: string, x = 300, y = 300, w = 600, h = 120) => ({
  type: 'text',
  name,
  text,
  x,
  y,
  w,
  h,
});
const panel = (page: Page) => page.getByTestId('panel');
const advanced = (page: Page) =>
  panel(page).getByLabel('Mức thuộc tính').getByRole('radio', { name: 'Nâng cao' }).click();
const fillField = async (page: Page, label: string, value: string) => {
  await panel(page).getByLabel(label, { exact: true }).fill(value);
  await page.keyboard.press('Enter');
};
const center = async (page: Page, testId: string) => {
  const b = (await page.getByTestId(testId).boundingBox())!;
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};
const rgb = (hex: string) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
// Ảnh PNG 1 × 1 và tệp âm thanh giả để thử tải lên.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const png = (name = 'meo.png') => ({ name, mimeType: 'image/png', buffer: PNG });

// ----- Màn thao tác -----

test('hít khoảng cách đều khi kéo, có vạch báo khoảng cách', async ({ page }) => {
  await addObjects(page, [box('A', 200, 300), box('B', 400, 300), box('C', 900, 600)]);
  // Sau A, B (hở 100): C dừng ở x = 600 dù thả lệch 3 đơn vị.
  await dragObjectBy(page, 'C', -297, -300, {
    before: async () => expect(page.getByTestId('gap-guide')).toHaveCount(2),
  });
  expect(await objByName(page, 'C')).toMatchObject({ x: 600, y: 300 });
  await expect(page.getByTestId('gap-guide')).toHaveCount(0);
});

test('hít vào chính giữa hai đối tượng', async ({ page }) => {
  await addObjects(page, [box('A', 200, 300), box('B', 700, 300), box('C', 1300, 300)]);
  await dragObjectBy(page, 'C', -853, 0);
  expect(await objByName(page, 'C')).toMatchObject({ x: 450, y: 300 });
});

test('đổi cỡ nhiều đối tượng cùng lúc bằng khung bao chung', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), box('B', 400, 300, 200, 100)]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await expect(page.getByTestId('group-box')).toBeVisible();
  // Khung bao (200, 200, 400 × 200) kéo góc dưới phải thành 800 × 400: mọi thứ gấp đôi quanh góc trên trái.
  await dragScreen(page, await center(page, 'mhandle-se'), await toScreen(page, 1000, 600));
  const a = await objByName(page, 'A');
  const b = await objByName(page, 'B');
  for (const [got, want] of [
    [a.x, 200],
    [a.y, 200],
    [a.w, 200],
    [a.h, 200],
    [b.x, 600],
    [b.y, 400],
    [b.w, 400],
    [b.h, 200],
  ])
    near(got, want, 4);
  await page.keyboard.press('Control+z');
  expect(await objByName(page, 'B')).toMatchObject({ x: 400, y: 300, w: 200, h: 100 });
});

test('xoay nhiều đối tượng quanh tâm khung bao chung', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), box('B', 400, 300, 200, 100)]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  const c = await toScreen(page, 400, 300);
  await dragScreen(page, await center(page, 'mhandle-rotate'), { x: c.x + 250, y: c.y });
  const a = await objByName(page, 'A');
  const b = await objByName(page, 'B');
  near(a.rot, 90, 3);
  near(b.rot, 90, 3);
  // Tâm A (250, 250) quay 90° quanh (400, 300) → (450, 150); tâm B (500, 350) → (350, 400).
  near(a.x + a.w / 2, 450, 12);
  near(a.y + a.h / 2, 150, 12);
  near(b.x + b.w / 2, 350, 12);
  near(b.y + b.h / 2, 400, 12);
  await page.keyboard.press('Control+z');
  expect(await objByName(page, 'A')).toMatchObject({ x: 200, y: 200, rot: 0 });
});

test('đối tượng khóa hoặc nằm trong Block thì không có khung đổi cỡ chung', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), { ...box('K', 500, 200), locked: true }]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'K', true);
  await expect(page.getByTestId('sel-box')).toHaveCount(2);
  await expect(page.getByTestId('group-box')).toHaveCount(0);
});

// ----- Text -----

test('định dạng chữ trong dòng: gạch chân, màu chọn là chỉnh riêng; đổi theme thì màu này giữ nguyên', async ({
  page,
}) => {
  await addObjects(page, [textObj('T', 'Text')]);
  await clickObject(page, 'T');
  await clickObject(page, 'T', { double: true });
  const bar = page.getByTestId('text-bar');
  await expect(bar).toBeVisible();
  await page.keyboard.type('Hello world');
  await page.keyboard.down('Shift');
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.up('Shift');
  await bar.getByRole('button', { name: 'Gạch chân' }).click();
  await bar.getByRole('button', { name: 'Màu chữ accent' }).click();
  expect((await state(page)).editing).toBeTruthy(); // bấm thanh định dạng không làm kết thúc sửa chữ
  await page.keyboard.press('Escape');
  // Màu chọn cho chữ trong dòng là chỉnh riêng: lưu mã màu cố định, không lưu token.
  const accent = (await course(page)).theme.tokens.color.accent.toUpperCase();
  expect((await objByName(page, 'T')).text).toBe(
    `Hello <span data-color="${accent}"><u>world</u></span>`,
  );

  const el = await objEl(page, 'T');
  await expect(el.locator('u')).toHaveText('world');
  const theme = (await course(page)).theme.tokens.color;
  await expect(el.locator('[data-color]')).toHaveCSS('color', rgb(theme.accent));
  await expect(el).toHaveCSS('color', rgb(theme.ink));
  await clickEmpty(page);
  await courseMenu(page, /Theme: Biển đêm/);
  const ocean = (await course(page)).theme.tokens.color;
  // Màu chọn trong dòng là chỉnh riêng (mã màu cố định): đổi theme không đổi màu này.
  expect(ocean.accent.toUpperCase()).not.toBe(theme.accent.toUpperCase());
  await expect((await objEl(page, 'T')).locator('[data-color]')).toHaveCSS(
    'color',
    rgb(theme.accent),
  );

  // Sửa lại lần nữa: định dạng cũ vẫn giữ.
  await clickObject(page, 'T');
  await clickObject(page, 'T', { double: true });
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  await page.keyboard.press('Escape');
  expect((await objByName(page, 'T')).text).toContain('<u>world');
  // Panel: chữ có định dạng thì không sửa bằng ô nhập; bỏ định dạng được.
  await expect(panel(page).getByLabel('Chữ', { exact: true })).toHaveCount(0);
  await panel(page).getByRole('button', { name: 'Bỏ định dạng trong dòng' }).click();
  expect((await objByName(page, 'T')).text).toBe('Hello world!');
  await expect(panel(page).getByLabel('Chữ', { exact: true })).toHaveValue('Hello world!');
});

test('cỡ chữ trong dòng và bỏ định dạng phần đang bôi', async ({ page }) => {
  await addObjects(page, [textObj('T', 'ab')]);
  await clickObject(page, 'T');
  await clickObject(page, 'T', { double: true });
  const bar = page.getByTestId('text-bar');
  await bar.getByRole('button', { name: 'Chữ lớn hơn' }).click();
  await page.keyboard.press('Escape');
  expect((await objByName(page, 'T')).text).toBe('<span data-size="1.5">ab</span>');
  await expect((await objEl(page, 'T')).locator('[data-size]')).toHaveCSS('font-size', '75px');

  await clickObject(page, 'T', { double: true });
  await bar.getByRole('button', { name: 'Bỏ định dạng' }).click();
  await page.keyboard.press('Escape');
  expect((await objByName(page, 'T')).text).toBe('ab');
});

test('viền chữ và bóng chữ ở chế độ Nâng cao; Cơ bản / Nâng cao được nhớ', async ({ page }) => {
  await addObjects(page, [textObj('T', 'Chữ')]);
  await selectInTree(page, 'T');
  await expect(panel(page).getByLabel('Viền chữ', { exact: true })).toHaveCount(0);
  await advanced(page);
  await fillField(page, 'Viền chữ', '4');
  await panel(page).getByLabel('Bóng chữ').getByRole('radio', { name: 'Nhẹ' }).click();
  expect((await objByName(page, 'T')).style).toEqual({ textStroke: 4, textShadow: 'soft' });
  const el = await objEl(page, 'T');
  await expect(el).toHaveCSS('-webkit-text-stroke-width', '4px');
  expect(await el.evaluate((n) => getComputedStyle(n).textShadow)).not.toBe('none');
  await expect(panel(page).getByLabel('Màu viền chữ', { exact: true })).toBeVisible();

  await saved(page); // tự lưu trễ 0,3 s: chờ lưu xong rồi mới tải lại
  await page.reload();
  await expect(canvas(page)).toBeVisible();
  await selectInTree(page, 'T');
  await expect(panel(page).getByLabel('Viền chữ', { exact: true })).toHaveValue('4');
  await panel(page).getByLabel('Mức thuộc tính').getByRole('radio', { name: 'Cơ bản' }).click();
  await expect(panel(page).getByLabel('Viền chữ', { exact: true })).toHaveCount(0);
});

test('Text nhiều nội dung: thêm, chọn cái đang hiện, sửa, xóa có hỏi; tối đa 12', async ({
  page,
}) => {
  await addObjects(page, [textObj('T', 'Một')]);
  await selectInTree(page, 'T');
  await advanced(page);
  await panel(page).getByRole('button', { name: '+ Nội dung' }).click();
  expect((await objByName(page, 'T')).text).toEqual(['Một', 'Nội dung 2']);
  await expect(await objEl(page, 'T')).toHaveText('Nội dung 2'); // nội dung vừa thêm đang hiện
  await panel(page).getByLabel('Chữ', { exact: true }).fill('Hai');
  await panel(page).getByLabel('Chữ', { exact: true }).blur();
  expect((await objByName(page, 'T')).text).toEqual(['Một', 'Hai']);

  await panel(page).getByRole('button', { name: 'Nội dung 1', exact: true }).click();
  await expect(await objEl(page, 'T')).toHaveText('Một');
  // Sửa tại chỗ sửa đúng nội dung đang hiện.
  await clickObject(page, 'T', { double: true });
  await page.keyboard.type('Một mới');
  await page.keyboard.press('Escape');
  expect((await objByName(page, 'T')).text).toEqual(['Một mới', 'Hai']);

  await panel(page).getByRole('button', { name: 'Xóa Nội dung 2' }).click();
  await expect(dialog(page)).toContainText('Xóa nội dung 2?');
  await confirmIn(page, 'Xóa');
  expect((await objByName(page, 'T')).text).toBe('Một mới');

  for (let i = 0; i < 11; i++)
    await panel(page).getByRole('button', { name: '+ Nội dung' }).click();
  expect((await objByName(page, 'T')).text).toHaveLength(12);
  await expect(panel(page).getByRole('button', { name: '+ Nội dung' })).toBeDisabled();
});

test('nhấp đúp tay nắm ở lề để co khung Text cho khít chữ', async ({ page }) => {
  await addObjects(page, [textObj('T', 'Hi')]);
  await clickObject(page, 'T');
  await page.getByTestId('handle-e').dblclick();
  const w = (await objByName(page, 'T')).w;
  expect(w).toBeLessThan(200);
  expect(w).toBeGreaterThan(20);
  await page.getByTestId('handle-s').dblclick();
  const h = (await objByName(page, 'T')).h;
  expect(h).toBeGreaterThan(55);
  expect(h).toBeLessThan(85); // một dòng chữ cỡ M (50 px, giãn dòng 1,35)
});

// ----- Hình -----

test('Hình: tỉ lệ cố định giữ khi đổi cỡ', async ({ page }) => {
  await tool(page, 'Hình').click();
  await panel(page).getByLabel('Tỉ lệ hình').getByRole('radio', { name: '1:1' }).click();
  expect(await objByName(page, 'Hình')).toMatchObject({ w: 400, h: 400 });
  const r = await rectOf(page, 'Hình');
  await dragScreen(
    page,
    await center(page, 'handle-se'),
    await toScreen(page, r.x + r.w + 100, r.y + r.h + 20),
  );
  const o = await objByName(page, 'Hình');
  expect(o.w).toBe(o.h);
  near(o.w, 500, 4);
  await fillField(page, 'W', '320');
  expect(await objByName(page, 'Hình')).toMatchObject({ w: 320, h: 320 });
  await panel(page).getByLabel('Tỉ lệ hình').getByRole('radio', { name: '16:9' }).click();
  expect(await objByName(page, 'Hình')).toMatchObject({ w: 320, h: 180 });
  await panel(page).getByLabel('Tỉ lệ hình').getByRole('radio', { name: 'Tự do' }).click();
  await fillField(page, 'H', '50');
  expect(await objByName(page, 'Hình')).toMatchObject({ w: 320, h: 50 });
});

test('Hình nhiều hình: thêm, chọn hình đang hiện, xóa có hỏi; chữ trên hình', async ({ page }) => {
  await tool(page, 'Hình').click();
  await advanced(page);
  await panel(page).getByRole('button', { name: '+ Hình' }).click();
  let items = (await objByName(page, 'Hình')).img.items;
  expect(items.map((i: { kind: string }) => i.kind)).toEqual(['color', 'sample']);
  const el = await objEl(page, 'Hình');
  await expect(el.locator('svg')).toHaveCount(1); // đang hiện Hình 1 (ảnh mẫu)
  await fillField(page, 'Chữ trên hình', 'Cat');
  await expect(el.locator('[data-img-text]')).toHaveText('Cat');
  expect((await objByName(page, 'Hình')).img.items[1].text).toBe('Cat');

  await panel(page).getByRole('button', { name: 'Hình 0', exact: true }).click();
  await expect(el.locator('svg')).toHaveCount(0);
  await expect(el.locator('[data-img-text]')).toHaveCount(0);
  // Đổi loại chỉ đổi hình đang hiện.
  // (Không còn loại "Ảnh mẫu": chọn "Ảnh" mà chưa tải tệp thì hiện ảnh mẫu.)
  await panel(page)
    .getByLabel('Loại hình')
    .getByRole('radio', { name: 'Ảnh', exact: true })
    .click();
  items = (await objByName(page, 'Hình')).img.items;
  expect(items.map((i: { kind: string }) => i.kind)).toEqual(['image', 'sample']);
  await expect(el.locator('svg')).toHaveCount(1);

  await panel(page).getByRole('button', { name: 'Xóa Hình 1' }).click();
  await expect(dialog(page)).toContainText('Xóa Hình 1?');
  await confirmIn(page, 'Xóa');
  expect((await objByName(page, 'Hình')).img.items).toHaveLength(1);
});

test('khung cắt ảnh: bấm đúp để vào, kéo để dời, cuộn để phóng, Esc để xong', async ({ page }) => {
  await tool(page, 'Hình').click();
  await panel(page)
    .getByLabel('Loại hình')
    .getByRole('radio', { name: 'Ảnh', exact: true })
    .click();
  await page.getByTestId('image-file').setInputFiles(png());
  await expect
    .poll(async () => (await objByName(page, 'Hình')).img.items[0].src ?? '')
    .toMatch(/^asset:/);
  expect(Object.values((await course(page)).library)).toMatchObject([
    { name: 'meo.png', type: 'image' },
  ]);

  await clickObject(page, 'Hình', { double: true });
  const id = (await objByName(page, 'Hình')).id;
  expect((await state(page)).sel).toEqual([id]);
  await expect(page.getByTestId('crop-box')).toBeVisible();
  await expect(page.getByTestId('handle-se')).toHaveCount(0); // đang chỉnh khung ảnh thì không đổi cỡ

  const r = await rectOf(page, 'Hình');
  const c = await toScreen(page, r.x + r.w / 2, r.y + r.h / 2);
  await page.mouse.move(c.x, c.y);
  await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await objByName(page, 'Hình')).img.items[0].crop?.zoom).toBe(1.1);
  await dragScreen(page, c, await toScreen(page, r.x + r.w / 2 + 100, r.y + r.h / 2 + 30));
  const crop = (await objByName(page, 'Hình')).img.items[0].crop;
  near(crop.x, 25, 1);
  near(crop.y, 40, 1);
  expect(crop.zoom).toBe(1.1);
  // Vị trí đối tượng không đổi khi đang chỉnh khung ảnh.
  expect(await objByName(page, 'Hình')).toMatchObject({ x: r.x, y: r.y });
  await expect((await objEl(page, 'Hình')).locator('img')).toHaveCSS(
    'object-position',
    `${crop.x}% ${crop.y}%`,
  );

  // Phóng tối đa 250 %.
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await objByName(page, 'Hình')).img.items[0].crop.zoom).toBe(2.5);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('crop-box')).toHaveCount(0);
  await expect(page.getByTestId('handle-se')).toHaveCount(1);
  // Cả lượt kéo / cuộn gộp lại, hoàn tác vài bước là về chưa cắt.
  await panel(page).getByRole('button', { name: 'Đặt lại' }).click();
  expect((await objByName(page, 'Hình')).img.items[0].crop).toBeUndefined();
});

// ----- Audio, Video, nhóm, ảnh nền -----

test('Audio / Video: tải tệp lên thư viện hoặc gắn link; Video có tự phát và nút điều khiển', async ({
  page,
}) => {
  await pickFromSplit(page, 'Media', 'Audio');
  await page
    .getByTestId('media-file')
    .setInputFiles({ name: 'chao.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('ID3-giả') });
  await expect(page.getByTestId('media-name')).toHaveText('chao.mp3');
  const audio = await objByName(page, 'Audio');
  expect(audio.config.src).toMatch(/^asset:/);
  expect((await course(page)).library[audio.config.src.slice(6)]).toMatchObject({
    name: 'chao.mp3',
    type: 'audio',
  });

  await pickFromSplit(page, 'Media', 'Video');
  await fillField(page, 'Link media', 'https://www.youtube.com/watch?v=abc');
  await panel(page).getByRole('switch', { name: 'Tự phát' }).click();
  await panel(page).getByRole('switch', { name: 'Nút điều khiển' }).click();
  expect((await objByName(page, 'Video')).config).toEqual({
    src: 'https://www.youtube.com/watch?v=abc',
    autoplay: true,
    controls: false,
  });
  await expect(page.getByTestId('media-name')).toHaveText('https://www.youtube.com/watch?v=abc');
});

test('tên nhóm: đặt ở Panel, hiện ở cây, mất khi bỏ nhóm', async ({ page }) => {
  await addObjects(page, [box('A', 200, 200), box('B', 500, 200)]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await expect(panel(page).getByLabel('Tên nhóm')).toHaveCount(0);
  await page.keyboard.press('Control+g');
  await fillField(page, 'Tên nhóm', 'Cụm mèo');
  expect((await objs(page)).map((o) => o.groupName)).toEqual(['Cụm mèo', 'Cụm mèo']);
  await expect(page.getByTestId('obj-tree')).toContainText('Cụm mèo · Nhóm · 2 đối tượng');
  // Nhân bản nhóm giữ tên nhóm.
  await page.keyboard.press('Control+d');
  expect((await objs(page)).filter((o) => o.groupName === 'Cụm mèo')).toHaveLength(4);
  await page.keyboard.press('Control+Shift+g');
  expect((await objs(page)).filter((o) => o.groupName)).toHaveLength(2);
});

test('ảnh nền của layer: tải lên, hiện trên khung, gỡ', async ({ page }) => {
  await page.getByTestId('bg-file').setInputFiles(png('nen.png'));
  await expect(page.getByTestId('bg-image-name')).toHaveText('nen.png');
  expect((await slide(page)).layers[0].bg.image).toMatch(/^asset:/);
  await expect(canvas(page).locator('.lt-layer__bgimg')).toHaveCount(1);
  await panel(page).getByRole('button', { name: 'Gỡ ảnh nền' }).click();
  expect((await slide(page)).layers[0].bg.image).toBeNull();
  await expect(canvas(page).locator('.lt-layer__bgimg')).toHaveCount(0);
});

// ----- Theme -----

test('màu chữ theo theme tự đổi cho đủ tương phản khi đặt nền tối; chỉnh riêng thì giữ', async ({
  page,
}) => {
  await addObjects(page, [textObj('T', 'Chữ')]);
  await selectInTree(page, 'T');
  const c = (await course(page)).theme.tokens.color;
  await expect(await objEl(page, 'T')).toHaveCSS('color', rgb(c.ink));
  await panel(page).getByRole('button', { name: 'Nền', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Màu theme ink' }).click();
  expect((await objByName(page, 'T')).style).toEqual({ fill: c.ink.toUpperCase() }); // màu chữ không bị lưu
  await expect(await objEl(page, 'T')).toHaveCSS('background-color', rgb(c.ink));
  await expect(await objEl(page, 'T')).toHaveCSS('color', rgb(c.card));

  await panel(page).getByRole('button', { name: 'Màu chữ', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Màu theme danger' }).click();
  await expect(await objEl(page, 'T')).toHaveCSS('color', rgb(c.danger));
});

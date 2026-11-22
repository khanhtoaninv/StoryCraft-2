// Mốc 6 · Content Card (KE-HOACH-DUNG.md, CARD-QUIZ-CHI-TIET §1–2): thư viện, 5 dạng, mẫu, phần,
// co đều, tràn, sửa tại chỗ, bấm một phần → Panel phần, kiểu theo theme, Mẫu của tôi.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import {
  canvas,
  clickEmpty,
  confirmIn,
  course,
  createCourse,
  dialog,
  dragScreen,
  editCourse,
  objByName,
  objs,
  rectOf,
  selectInTree,
  tool,
  toScreen,
  themeKeep,
  legacyType,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const DEFAULT = JSON.parse(readFileSync('docs/theme-mac-dinh.json', 'utf8'));
const OCEAN = JSON.parse(readFileSync('src/lecture/themes/ocean.json', 'utf8'));
const rgb = (hex: string) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
const panel = (page: Page) => page.getByTestId('panel');
const library = (page: Page) => page.getByTestId('template-library');
const frame = (page: Page) => page.getByTestId('play-frame');
const cardOf = async (page: Page) => (await objs(page)).find((o) => o.type === 'contentCard');
const root = (page: Page) => canvas(page).locator('.lc').first();

/** Chèn một Content Card từ thư viện: chọn dạng (tab) rồi mẫu. */
async function insertCard(page: Page, form: string, preset: string) {
  await tool(page, 'Content Card').click();
  await expect(library(page)).toBeVisible();
  await library(page).getByRole('tab', { name: form, exact: true }).click();
  await library(page).locator(`button.cl-item[data-preset="${preset}"]`).click();
  await expect(library(page)).toHaveCount(0);
}
/** Sửa dữ liệu card đầu tiên của layer đang soạn. */
async function patchCard(page: Page, src: string) {
  await editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'contentCard') { ${src} }`,
  );
}
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}

test('thư viện Content Card: 6 dạng (0.10.27 thêm Card Đọc) và Mẫu của tôi; chèn mẫu "Ảnh trên"', async ({
  page,
}) => {
  await createCourse(page);
  await tool(page, 'Content Card').click();
  await expect(library(page).getByRole('tablist', { name: 'Dạng' }).getByRole('tab')).toHaveText([
    'Card ảnh',
    'Card thông tin',
    'So sánh',
    'Flashcard',
    'Sơ đồ',
    'Card Đọc',
    'Mẫu của tôi (0)',
  ]);
  // Ảnh thu nhỏ vẽ bằng theme của course.
  // Mốc 10 đợt 8: Ảnh trái, Ảnh phủ chữ gom vào Ảnh trên (đổi kiểu ở Panel).
  await expect(library(page).locator('.cl-item')).toHaveCount(3);
  await expect(library(page).locator('.cl-thumb .lc').first()).toHaveCSS(
    'background-color',
    rgb(DEFAULT.tokens.color.card),
  );
  await library(page).locator('button.cl-item[data-preset="media-vertical"]').click();
  const card = await cardOf(page);
  expect(card.card).toMatchObject({ form: 'media', preset: 'media-vertical', layout: 'column' });
  await expect(root(page)).toHaveAttribute('data-card', 'media');
  await expect(panel(page).getByTestId('panel-head')).toContainText('Content Card');
});

const FORMS: [string, string, string][] = [
  ['Card ảnh', 'media-video', 'media'],
  ['Card thông tin', 'info-list', 'info'],
  ['So sánh', 'compare-basic', 'compare'],
  ['Flashcard', 'flash-basic', 'flash'],
  ['Sơ đồ', 'diagram-spider', 'diagram'],
  ['Sơ đồ', 'diagram-venn', 'diagram'],
  ['Sơ đồ', 'diagram-tree', 'diagram'],
  ['Sơ đồ', 'diagram-flow', 'diagram'],
];
for (const [tab, preset, form] of FORMS) {
  test(`dạng ${form} · mẫu ${preset}: chèn, vẽ được, hoàn tác được`, async ({ page }) => {
    await createCourse(page);
    await insertCard(page, tab, preset);
    await expect(root(page)).toHaveAttribute('data-card', form);
    await expect(root(page)).toHaveAttribute('data-preset', preset);
    await expect(root(page).locator('.lc-txt').first()).toBeVisible();
    // Card là một đối tượng, không tách thành đối tượng rời.
    expect((await objs(page)).length).toBe(1);
    await page.keyboard.press('Control+z');
    expect((await objs(page)).length).toBe(0);
  });
}

test('đổi mẫu trong cùng dạng không mất nội dung; đổi dạng vẫn giữ chữ trùng khóa', async ({
  page,
}) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await patchCard(page, `o.card.text.title = 'Dog'; o.card.text.sub = 'A friendly pet';`);
  await expect(root(page).locator('.lc-title')).toHaveText('Dog');
  await panel(page).locator('button.pc-preset[data-preset="media-vocab"]').click();
  let c = (await cardOf(page)).card;
  expect(c.preset).toBe('media-vocab');
  expect(c.text).toMatchObject({ title: 'Dog', sub: 'A friendly pet' });
  expect(c.parts.sub).toBe(false);
  await expect(root(page).locator('.lc-sub')).toHaveCount(0);
  await expect(root(page).locator('.lc-aud')).toHaveCount(1);
  await panel(page).locator('button.pc-preset[data-preset="media-horizontal"]').click();
  await expect(root(page)).toHaveAttribute('data-layout', 'row');
  await expect(root(page).locator('.lc-sub')).toHaveText('A friendly pet');
  await panel(page).getByLabel('Dạng card').selectOption('info');
  c = (await cardOf(page)).card;
  expect(c.form).toBe('info');
  expect(c.text.title).toBe('Dog');
  await expect(root(page).locator('.lc-title')).toHaveText('Dog');
});

test('phần bật / tắt trên Panel; bấm một phần → Panel của phần đó', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await expect(root(page).locator('[data-part="chip"]')).toHaveCount(1);
  await panel(page).getByRole('switch', { name: 'Phần Nhãn', exact: true }).click();
  await expect(root(page).locator('[data-part="chip"]')).toHaveCount(0);
  await panel(page).getByRole('switch', { name: 'Phần Thẻ' }).click();
  await expect(root(page).locator('.lc-tag')).toHaveCount(2);
  // Bấm phần Mô tả trên card: Panel hiện ô của phần đó.
  await root(page).locator('[data-part="sub"]').click();
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Mô tả');
  await panel(page).getByLabel('Mô tả', { exact: true }).fill('Chữ mới');
  await panel(page).getByLabel('Mô tả', { exact: true }).blur();
  await expect(root(page).locator('.lc-sub')).toHaveText('Chữ mới');
  // Bấm phần Ảnh: Panel hiện ô ảnh (tải lên, khung cắt, phóng). Chưa có ảnh thì không hiện khung
  // (0.6.26), nên gắn ảnh trước.
  await editCourse(page, `d.library.a_pic = { name: 'pic.png', type: 'image', src: '${PNG}' };`);
  await patchCard(page, `o.card.media.img = 'asset:a_pic';`);
  await root(page).locator('[data-part="img"]').click();
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Ảnh');
  await expect(panel(page).getByLabel('Phóng ảnh')).toBeVisible();
});

test('sửa chữ tại chỗ: bấm đúp phần chữ, gõ, bấm ra ngoài', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await root(page).locator('.lc-title').dblclick();
  await expect(root(page).locator('.lc-title')).toHaveAttribute('contenteditable', 'true');
  await page.keyboard.type('Con mèo');
  await clickEmpty(page);
  expect((await cardOf(page)).card.text.title).toBe('Con mèo');
  await expect(root(page).locator('.lc-title')).toHaveText('Con mèo');
  await page.keyboard.press('Control+z');
  expect((await cardOf(page)).card.text.title).toBe('Tiêu đề');
});

test('co đều: kéo góc đổi hệ số và giữ tỉ lệ; kéo cạnh qua điểm gãy đổi bố cục', async ({
  page,
}) => {
  await createCourse(page);
  await legacyType(page); // card Theo khung chỉ có ở course cũ; course mới mặc định Theo slide (0.10.23)
  await insertCard(page, 'Card ảnh', 'media-vertical');
  const before = await cardOf(page);
  const font0 = await root(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const se = (await page.getByTestId('handle-se').boundingBox())!;
  const from = { x: se.x + se.width / 2, y: se.y + se.height / 2 };
  const k = (await toScreen(page, 100, 0)).x - (await toScreen(page, 0, 0)).x;
  await dragScreen(page, from, { x: from.x + k, y: from.y + k });
  const after = await cardOf(page);
  expect(after.card.scale).toBeGreaterThan(before.card.scale);
  expect(after.w / after.h).toBeCloseTo(before.w / before.h, 1);
  const font1 = await root(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(font1 / font0).toBeCloseTo(after.card.scale / before.card.scale, 1);
  // Kéo cạnh phải cho card rộng hơn hẳn chiều cao: bố cục dọc → ngang, hệ số giữ nguyên.
  const e = (await page.getByTestId('handle-e').boundingBox())!;
  const fromE = { x: e.x + e.width / 2, y: e.y + e.height / 2 };
  await dragScreen(page, fromE, { x: fromE.x + 4.5 * k, y: fromE.y });
  const wide = await cardOf(page);
  expect(wide.card.scale).toBe(after.card.scale);
  expect(wide.card.layout).toBe('row');
  await expect(root(page)).toHaveAttribute('data-layout', 'row');
});

test('tràn: ẩn dần phần kém quan trọng, tiêu đề không bao giờ ẩn, có cảnh báo khi soạn', async ({
  page,
}) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await expect(root(page)).not.toHaveAttribute('data-over', '1');
  await patchCard(page, `o.h = 170;`);
  await expect(root(page)).toHaveAttribute('data-over', '1');
  const hid = (await root(page).getAttribute('data-hid')) ?? '';
  expect(hid.split(' ')).toContain('sub');
  expect(hid.split(' ')).not.toContain('title');
  await expect(root(page).locator('.lc-title')).toHaveCount(1);
  // Dữ liệu không đổi: phần vẫn bật, chỉ không vẽ.
  expect((await cardOf(page)).card.parts.sub).toBe(true);
  await patchCard(page, `o.h = 620;`);
  await expect(root(page)).not.toHaveAttribute('data-over', '1');
  await expect(root(page).locator('.lc-sub')).toHaveCount(1);
});

test('chữ nhỏ hơn ngưỡng chiếu thì cảnh báo khi soạn', async ({ page }) => {
  await createCourse(page);
  await legacyType(page); // card Theo khung chỉ có ở course cũ; course mới mặc định Theo slide (0.10.23)
  await insertCard(page, 'Card thông tin', 'info-icon');
  await expect(root(page)).not.toHaveAttribute('data-small-card', '1');
  // Ngưỡng cảnh báo: hệ số co dưới 1,0 (bản 0.6.9; trước là dưới 1,5).
  await panel(page).getByLabel('Hệ số co').fill('1');
  await panel(page).getByLabel('Hệ số co').blur();
  await expect(root(page)).not.toHaveAttribute('data-small-card', '1');
  await panel(page).getByLabel('Hệ số co').fill('0.9');
  await panel(page).getByLabel('Hệ số co').blur();
  await expect(root(page)).toHaveAttribute('data-small-card', '1');
});

test('hình thức lấy từ theme; chỉnh riêng từng ô và "về theme"', async ({ page }) => {
  await createCourse(page);
  await legacyType(page);
  await insertCard(page, 'Card thông tin', 'info-icon');
  const c = DEFAULT.tokens.color;
  await expect(root(page)).toHaveCSS('background-color', rgb(c.card));
  await expect(root(page).locator('.lc-badge')).toHaveCSS('background-color', rgb(c.primary));
  await expect(root(page)).toHaveCSS('border-top-left-radius', '20px');
  // Chỉnh riêng bo góc: có dấu chỉnh riêng, về theme được.
  // Mục Kiểu của card gập sẵn (bản 0.7.9): mở ra rồi chỉnh.
  await panel(page).getByRole('button', { name: 'Kiểu', exact: true }).click();
  await panel(page).getByLabel('Bo góc').fill('4');
  await panel(page).getByLabel('Bo góc').blur();
  await expect(root(page)).toHaveCSS('border-top-left-radius', '4px');
  expect((await cardOf(page)).card.look).toEqual({ radius: 4 });
  // Đổi theme: ô theo theme đổi, ô chỉnh riêng giữ.
  await themeKeep(page, /Theme: Biển đêm/);
  await legacyType(page); // theme có sẵn có `type`: giả course cũ lần nữa
  await expect(root(page)).toHaveCSS('background-color', rgb(OCEAN.tokens.color.card));
  await expect(root(page)).toHaveCSS('border-top-left-radius', '4px');
  await selectInTree(page, 'Biểu tượng + chữ');
  await panel(page).getByRole('button', { name: 'Bo góc: về theme' }).click();
  await expect(root(page)).toHaveCSS('border-top-left-radius', '8px');
  expect((await cardOf(page)).card.look).toEqual({});
});

test('so sánh: thêm cột, xóa cột có hỏi; sơ đồ: đổi kiểu giữ chữ', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'So sánh', 'compare-basic');
  await expect(root(page).locator('.lc-cmp__col')).toHaveCount(2);
  await panel(page).getByRole('button', { name: '+ Cột' }).click();
  await expect(root(page).locator('.lc-cmp__col')).toHaveCount(3);
  await panel(page).getByRole('button', { name: 'Xóa cột 3' }).click();
  await expect(dialog(page)).toBeVisible();
  await confirmIn(page, 'Xóa');
  await expect(root(page).locator('.lc-cmp__col')).toHaveCount(2);

  await panel(page).getByLabel('Dạng card').selectOption('diagram');
  await expect(root(page).locator('.lc-dia')).toHaveAttribute('data-kind', 'spider');
  const texts = await root(page).locator('.lc-node').allTextContents();
  await panel(page).getByLabel('Dạng sơ đồ').selectOption('tree');
  await expect(root(page).locator('.lc-dia')).toHaveAttribute('data-kind', 'tree');
  expect(await root(page).locator('.lc-node').allTextContents()).toEqual(texts);
});

test('flashcard: khi dạy bấm để lật qua lại, nút ↻ về mặt trước; phím Enter cũng lật', async ({
  page,
}) => {
  await createCourse(page);
  await insertCard(page, 'Flashcard', 'flash-basic');
  // Khi soạn: đổi mặt đang soạn trên Panel.
  await panel(page).getByRole('radio', { name: 'Sau' }).click();
  await expect(root(page).getByTestId('flash')).toHaveAttribute('data-side', 'back');
  await panel(page).getByRole('radio', { name: 'Trước' }).click();
  await preview(page);
  const flash = frame(page).getByTestId('flash');
  await expect(flash).toHaveAttribute('data-side', 'front');
  await flash.click();
  await expect(flash).toHaveAttribute('data-side', 'back');
  await flash.getByRole('button', { name: 'Về mặt trước' }).click();
  await expect(flash).toHaveAttribute('data-side', 'front');
  await flash.focus();
  await page.keyboard.press('Enter');
  await expect(flash).toHaveAttribute('data-side', 'back');
  // Phím lật không làm chuyển slide.
  await expect(page.getByTestId('play-count')).toHaveText('1 / 1');
});

test('card hiện so le từng phần khi có hiệu ứng vào', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) o.fx = { enter: 'fade' };`,
  );
  await preview(page);
  const card = frame(page).locator('.lc');
  await expect(card).toHaveAttribute('data-stagger', '1');
  const delays = await card
    .locator('[style*="--i"]')
    .evaluateAll((els) => els.map((el) => parseFloat(getComputedStyle(el).animationDelay)));
  expect(delays.length).toBeGreaterThan(2);
  expect(delays[1] - delays[0]).toBeCloseTo(0.09, 2);
});

test('Mẫu của tôi: lưu card đã chỉnh, chèn lại từ thư viện, xóa mẫu có hỏi', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Card thông tin', 'info-number');
  await patchCard(page, `o.card.text.title = 'Mẫu riêng';`);
  await panel(page).getByRole('button', { name: 'Lưu vào Mẫu của tôi' }).click();
  await dialog(page).getByRole('textbox').fill('Số của tôi');
  await confirmIn(page, 'Lưu');
  const tpl = (await course(page)).templates;
  expect(tpl).toHaveLength(1);
  expect(tpl[0]).toMatchObject({ name: 'Số của tôi', kind: 'contentCard' });
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Mẫu của tôi (1)' }).click();
  await library(page).locator(`[data-template="${tpl[0].id}"]`).click();
  // Mẫu có ô thay (app đề xuất lúc lưu): hộp "Điền nội dung"; Bỏ qua giữ nội dung mẫu.
  await dialog(page).getByRole('button', { name: 'Bỏ qua', exact: true }).click();
  const cards = (await objs(page)).filter((o) => o.type === 'contentCard');
  expect(cards).toHaveLength(2);
  expect(cards[1].card.text.title).toBe('Mẫu riêng');
  expect(cards[1].id).not.toBe(cards[0].id);
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Mẫu của tôi (1)' }).click();
  await library(page).getByRole('button', { name: 'Xóa mẫu Số của tôi' }).click();
  await confirmIn(page, 'Xóa');
  expect((await course(page)).templates).toHaveLength(0);
  await expect(library(page).getByRole('tab', { name: 'Mẫu của tôi (0)' })).toBeVisible();
});

test('card có đủ thuộc tính đối tượng chung: kéo, ẩn lúc đầu, trigger bấm', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Card thông tin', 'info-icon');
  const name = (await cardOf(page)).name;
  const r0 = await rectOf(page, name);
  const from = await toScreen(page, r0.x + r0.w / 2, r0.y + r0.h / 2);
  await dragScreen(page, from, { x: from.x + 60, y: from.y + 40 });
  const moved = await objByName(page, name);
  expect(moved.x).toBeGreaterThan(r0.x);
  await editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) {
       sl.vars = [{ name: 'n', type: 'number', value: 0 }];
       const o = sl.layers[0].objects[0];
       sl.triggers.push({ id: 't1', event: 'click', source: o.id, action: 'addVar', target: 'n', value: 1, conds: [] });
     }`,
  );
  await preview(page);
  await frame(page).locator('.lc-title').click();
  expect(
    await page.evaluate(
      () =>
        (window as unknown as { __scPlay: { rt: { run: { vars: { n: number } } } } }).__scPlay.rt
          .run.vars.n,
    ),
  ).toBe(1);
});

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('khung cắt ảnh của card: bấm đúp phần ảnh rồi kéo để dời, cuộn để phóng, Esc để xong', async ({
  page,
}) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await editCourse(page, `d.library.a_pic = { name: 'pic.png', type: 'image', src: '${PNG}' };`);
  await patchCard(page, `o.card.media.img = 'asset:a_pic';`);
  const pic = root(page).locator('[data-part="img"]');
  await pic.dblclick({ position: { x: 40, y: 40 } });
  await expect(page.getByTestId('crop-box')).toBeVisible();
  const b = (await pic.boundingBox())!;
  const from = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  await dragScreen(page, from, { x: from.x - b.width / 4, y: from.y });
  let crop = (await cardOf(page)).card.look.imgCrop;
  expect(crop.x).toBeGreaterThan(70);
  expect(crop.y).toBe(50);
  await page.mouse.move(from.x, from.y);
  await page.mouse.wheel(0, -100);
  await expect.poll(async () => (await cardOf(page)).card.look.imgCrop.zoom).toBeGreaterThan(1);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('crop-box')).toHaveCount(0);
  crop = (await cardOf(page)).card.look.imgCrop;
  await expect(pic.locator('img')).toHaveCSS('object-position', `${crop.x}% ${crop.y}%`);
});

test('kéo góc: chữ co theo ngay trong lúc kéo', async ({ page }) => {
  await createCourse(page);
  await legacyType(page); // card Theo khung chỉ có ở course cũ; course mới mặc định Theo slide (0.10.23)
  await insertCard(page, 'Card thông tin', 'info-icon');
  const font0 = await root(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  const se = (await page.getByTestId('handle-se').boundingBox())!;
  const from = { x: se.x + se.width / 2, y: se.y + se.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + 60, from.y + 60, { steps: 6 });
  const mid = await root(page).evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(mid).toBeGreaterThan(font0);
  expect((await cardOf(page)).card.scale).toBe(1.5); // chưa nhả chuột: dữ liệu chưa đổi
  await page.mouse.up();
  expect((await cardOf(page)).card.scale).toBeGreaterThan(1.5);
});

test('sơ đồ: gắn ảnh cho một ô (tùy chọn)', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Sơ đồ', 'diagram-tree');
  await root(page).locator('.lc-node[data-part="node:1"]').click();
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Ô 2');
  await editCourse(page, `d.library.a_pic = { name: 'pic.png', type: 'image', src: '${PNG}' };`);
  await patchCard(page, `o.card.media['node:1'] = 'asset:a_pic';`);
  await expect(root(page).locator('[data-part="node:1"] .lc-node__img img')).toHaveCount(1);
  await expect(root(page).locator('.lc-node__img')).toHaveCount(1);
});

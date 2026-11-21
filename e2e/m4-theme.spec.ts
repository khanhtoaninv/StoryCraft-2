// Mốc 4 · Theme (KE-HOACH-DUNG.md).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  clickEmpty,
  confirmIn,
  course,
  courseMenu,
  createCourse,
  dialog,
  objByName,
  objEl,
  sampleCourse,
  selectInTree,
  tool,
  themeKeep,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const DEFAULT = JSON.parse(readFileSync('docs/theme-mac-dinh.json', 'utf8'));
const OCEAN = JSON.parse(readFileSync('src/lecture/themes/ocean.json', 'utf8'));
const WARM = JSON.parse(readFileSync('src/lecture/themes/am-ap.json', 'utf8'));
const panel = (page: Page) => page.getByTestId('panel');
const rgb = (hex: string) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
const themeFile = (data: unknown, name = 'theme.json') => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.from(JSON.stringify(data)),
});
const noToast = (page: Page) =>
  expect(page.locator('.ui-toast')).toHaveCount(0, { timeout: 10_000 });

async function setup(page: Page) {
  await createCourse(page);
  await addObjects(page, [
    {
      type: 'text',
      name: 'Theo theme',
      text: 'Theo theme',
      x: 100,
      y: 100,
      w: 600,
      h: 120,
      img: undefined,
    },
    { type: 'text', name: 'Chỉnh riêng', text: 'Chỉnh riêng', x: 100, y: 300, w: 600, h: 120 },
    { type: 'button', name: 'Nút', text: 'Start', x: 100, y: 500, w: 360, h: 110 },
  ]);
}

test('mọi đối tượng lấy mặc định từ token theme', async ({ page }) => {
  await setup(page);
  const c = DEFAULT.tokens.color;
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('color', rgb(c.ink));
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('font-size', '50px');
  // Đồng bộ 10: nút mặc định nền trắng (token card), chữ ink.
  await expect(await objEl(page, 'Nút')).toHaveCSS('background-color', rgb(c.card));
  await expect(await objEl(page, 'Nút')).toHaveCSS('color', rgb(c.ink));
  expect(
    await (await objEl(page, 'Nút')).evaluate((el) => getComputedStyle(el).fontFamily),
  ).toContain('Inter');
  await expect(canvas(page).locator('.lt-layer__bg').first()).toHaveCSS(
    'background-color',
    rgb(c.paper),
  );
  // Đối tượng không lưu giá trị giao diện nào khi chưa chỉnh riêng.
  expect((await objByName(page, 'Theo theme')).style).toBeUndefined();
});

test('đổi theme: mọi đối tượng đổi giao diện, ô chỉnh riêng giữ nguyên', async ({ page }) => {
  await setup(page);
  await selectInTree(page, 'Chỉnh riêng');
  await panel(page).getByRole('button', { name: 'Màu chữ', exact: true }).click();
  await panel(page).getByLabel('Màu chữ: màu riêng').fill('#ff0000');
  expect((await objByName(page, 'Chỉnh riêng')).style).toEqual({ color: '#FF0000' });
  await clickEmpty(page);

  await themeKeep(page, /Theme: Biển đêm/);
  expect((await course(page)).theme.id).toBe('ocean');
  const c = OCEAN.tokens.color;
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('color', rgb(c.ink));
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('font-size', '46px');
  expect(
    await (await objEl(page, 'Theo theme')).evaluate((el) => getComputedStyle(el).fontFamily),
  ).toContain('Lexend');
  await expect(await objEl(page, 'Nút')).toHaveCSS('background-color', rgb(c.card));
  await expect(canvas(page).locator('.lt-layer__bg').first()).toHaveCSS(
    'background-color',
    rgb(c.paper),
  );
  // Ô đã chỉnh riêng giữ nguyên; ô khác của cùng đối tượng vẫn theo theme mới.
  await expect(await objEl(page, 'Chỉnh riêng')).toHaveCSS('color', 'rgb(255, 0, 0)');
  await expect(await objEl(page, 'Chỉnh riêng')).toHaveCSS('font-size', '46px');
  // Đổi theme là một bước hoàn tác.
  await page.keyboard.press('Control+z');
  expect((await course(page)).theme.id).toBe('soft-mono');
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('color', rgb(DEFAULT.tokens.color.ink));
});

test('đổi theme không làm đổi một điểm ảnh nào của UI app', async ({ page }) => {
  await setup(page);
  await clickEmpty(page);
  await noToast(page);
  // Chờ phông chữ của UI tải xong để ảnh trước / sau không khác nhau vì phông dự phòng.
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByTestId('save-status')).toHaveText('Đã lưu');
  const shot = () =>
    page.screenshot({
      // Nút "Theme: <tên>" ghi tên theme của course (dữ liệu course, như tên course) nên che như phần bài giảng.
      // Vùng sân khấu cũng che: mép dưới của khung slide nằm ở điểm ảnh lẻ nên một hàng điểm ảnh
      // đầu ra ngoài vùng che của [data-lecture] (không phải UI của app).
      mask: [
        page.locator('[data-lecture]'),
        page.getByTestId('theme-btn'),
        page.getByTestId('stage'),
      ],
      animations: 'disabled',
      caret: 'hide',
    });
  await page.mouse.move(2, 2);
  const before = await shot();
  await courseMenu(page, /Theme: Biển đêm/);
  await noToast(page);
  await expect(page.getByTestId('save-status')).toHaveText('Đã lưu');
  await page.mouse.move(2, 2);
  const after = await shot();
  expect((await course(page)).theme.id).toBe('ocean');
  // So từng điểm ảnh (ngưỡng màu chặt 0,02: chỉ bỏ qua lệch 1–3 / 255 ở mép bo góc khối nổi).
  const { writeFileSync, rmSync, mkdirSync } = await import('node:fs');
  const { dirname } = await import('node:path');
  const ref = test.info().snapshotPath('ui-truoc.png');
  mkdirSync(dirname(ref), { recursive: true });
  writeFileSync(ref, before);
  try {
    expect(after, 'ảnh chụp UI (đã che phần bài giảng) phải giống hệt').toMatchSnapshot(
      'ui-truoc.png',
      {
        maxDiffPixels: 0,
        threshold: 0.02,
      },
    );
  } finally {
    rmSync(dirname(ref), { recursive: true, force: true });
  }
  // Token UI không đổi.
  const ui = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--ui-accent').trim(),
  );
  expect(ui).toBe('#0b8ce9');
});

test('Panel cho thấy ô "chỉnh riêng"; "về theme" từng ô và cả đối tượng', async ({ page }) => {
  await setup(page);
  await selectInTree(page, 'Theo theme');
  await expect(panel(page).getByRole('button', { name: 'Về theme', exact: true })).toBeDisabled();
  await expect(panel(page).locator('.ui-override')).toHaveCount(0);

  await panel(page)
    .getByLabel('Cỡ chữ', { exact: true })
    .getByRole('radio', { name: 'XL' })
    .click();
  await panel(page).getByLabel('Căn ngang').getByRole('radio', { name: 'Giữa' }).click();
  expect((await objByName(page, 'Theo theme')).style).toEqual({ size: 'XL', align: 'center' });
  await expect(panel(page).locator('.ui-override')).toHaveCount(2);
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('font-size', '120px');

  // Về theme từng ô.
  await panel(page).getByRole('button', { name: 'Cỡ chữ: về theme' }).click();
  expect((await objByName(page, 'Theo theme')).style).toEqual({ align: 'center' });
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('font-size', '50px');

  // Về theme cả đối tượng.
  await panel(page).getByRole('button', { name: 'Về theme', exact: true }).click();
  expect((await objByName(page, 'Theo theme')).style).toBeUndefined();
  await expect(panel(page).locator('.ui-override')).toHaveCount(0);
});

test('"Về theme" khi chọn nhiều thì hỏi xác nhận', async ({ page }) => {
  await setup(page);
  await selectInTree(page, 'Theo theme');
  await panel(page)
    .getByLabel('Cỡ chữ', { exact: true })
    .getByRole('radio', { name: 'L', exact: true })
    .click();
  await selectInTree(page, 'Chỉnh riêng', true);
  await panel(page).getByRole('button', { name: 'Về theme', exact: true }).click();
  await expect(dialog(page)).toContainText('Đưa 2 đối tượng về theme?');
  await confirmIn(page, 'Thôi');
  expect((await objByName(page, 'Theo theme')).style).toEqual({ size: 'L' });
  await panel(page).getByRole('button', { name: 'Về theme', exact: true }).click();
  await confirmIn(page, 'Về theme');
  expect((await objByName(page, 'Theo theme')).style).toBeUndefined();
});

test('chọn màu trong bảng màu theme là chỉnh riêng: đổi theme thì màu giữ nguyên', async ({
  page,
}) => {
  await setup(page);
  await selectInTree(page, 'Theo theme');
  await panel(page).getByRole('button', { name: 'Màu chữ', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Màu theme accent' }).click();
  expect((await objByName(page, 'Theo theme')).style).toEqual({
    color: DEFAULT.tokens.color.accent.toUpperCase(),
  });
  await expect(await objEl(page, 'Theo theme')).toHaveCSS(
    'color',
    rgb(DEFAULT.tokens.color.accent),
  );
  await themeKeep(page, /Theme: Biển đêm/);
  // Màu đã chọn không đổi theo theme mới (app hỏi, chọn Giữ chỉnh riêng).
  await expect(await objEl(page, 'Theo theme')).toHaveCSS(
    'color',
    rgb(DEFAULT.tokens.color.accent),
  );
});

test('nhập theme thiếu khóa: lấy theme mặc định cho khóa thiếu và báo', async ({ page }) => {
  await setup(page);
  const partial = structuredClone(OCEAN);
  partial.id = 'thieu';
  partial.name = 'Thiếu khóa';
  delete partial.tokens.lesson;
  delete partial.tokens.space.xl;
  await page.getByTestId('theme-file').setInputFiles(themeFile(partial));
  await expect(page.locator('.ui-toast--warn')).toContainText('thiếu 2 khóa');
  await expect(page.locator('.ui-toast--warn')).toContainText('theme mặc định');
  const t = (await course(page)).theme;
  expect(t.id).toBe('thieu');
  expect(t.tokens.lesson).toEqual(DEFAULT.tokens.lesson);
  expect(t.tokens.space.xl).toBe(DEFAULT.tokens.space.xl);
  expect(t.tokens.color).toEqual(OCEAN.tokens.color);
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('color', rgb(OCEAN.tokens.color.ink));
});

test('nhập theme không hợp lệ (tương phản kém, sai kiểu, JSON hỏng): từ chối, theme giữ nguyên', async ({
  page,
}) => {
  await setup(page);
  const before = (await course(page)).theme;
  const lowContrast = structuredClone(DEFAULT);
  lowContrast.tokens.color.ink = '#EEEEEE';
  const wrongType = structuredClone(DEFAULT);
  wrongType.tokens.space.md = 'to';
  for (const [data, msg] of [
    [lowContrast, 'Tương phản'],
    [wrongType, 'tokens.space.md'],
  ] as const) {
    await page.getByTestId('theme-file').setInputFiles(themeFile(data));
    await expect(page.locator('.ui-toast--error').last()).toContainText(msg);
  }
  await page.getByTestId('theme-file').setInputFiles({
    name: 'hong.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{ hỏng'),
  });
  await expect(page.locator('.ui-toast--error').last()).toContainText('Không nhập được theme');
  expect((await course(page)).theme).toEqual(before);
});

test('xuất theme ra JSON rồi nhập lại vào course khác', async ({ page }) => {
  await createCourse(page, 'Nguồn', { theme: 'Biển đêm' });
  expect((await course(page)).theme).toEqual(OCEAN);
  await page.getByRole('button', { name: 'Menu course' }).click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: 'Xuất theme (JSON)' }).click(),
  ]);
  const text = readFileSync(await download.path(), 'utf8');
  expect(JSON.parse(text)).toEqual(OCEAN);

  await createCourse(page, 'Đích');
  expect((await course(page)).theme.id).toBe('soft-mono');
  await page
    .getByTestId('theme-file')
    .setInputFiles({ name: 'ocean.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.locator('.ui-toast').last()).toContainText('Đã đổi sang theme');
  expect((await course(page)).theme).toEqual(OCEAN);
});

test('cảnh báo chữ nhỏ hơn ngưỡng chiếu (24 px ở khung 1080)', async ({ page }) => {
  await setup(page);
  await selectInTree(page, 'Theo theme');
  await expect(page.getByTestId('small-text-warn')).toHaveCount(0);
  await panel(page).getByLabel('Cỡ chữ riêng').fill('20');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('small-text-warn')).toBeVisible();
  await expect(await objEl(page, 'Theo theme')).toHaveAttribute('data-small', '1');
  await panel(page).getByLabel('Cỡ chữ riêng').fill('24');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('small-text-warn')).toHaveCount(0);
});

test('tôn trọng prefers-reduced-motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await setup(page);
  expect(
    await (await objEl(page, 'Nút')).evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe('0s');
  expect(await tool(page, 'Text').evaluate((el) => getComputedStyle(el).transitionProperty)).toBe(
    'none',
  );
});

test('theme có sẵn có bản mới: hỏi "Cập nhật theme", không tự đổi', async ({ page }) => {
  const old = sampleCourse();
  old.theme.version = 0;
  old.theme.tokens.color.primary = '#111111';
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles({
    name: 'cu.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  });
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await expect(dialog(page)).toContainText('Cập nhật theme?');
  expect((await course(page)).theme.version).toBe(0);
  await confirmIn(page, 'Để sau');
  expect((await course(page)).theme.tokens.color.primary).toBe('#111111');

  await page.reload();
  await expect(dialog(page)).toContainText('Cập nhật theme?');
  await confirmIn(page, 'Cập nhật');
  // Course mẫu dùng theme id "default" (nay là Ấm áp, SPEC §7.4 bản 2.4).
  expect((await course(page)).theme).toEqual(WARM);
});

test('course mẫu vẽ được bằng theme (kiểm hồi quy với dữ liệu thật)', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles('docs/vi-du/course-mau.json');
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await expect(canvas(page).locator('[data-oid="o_title"]')).toHaveCSS('font-size', '120px');
  await expect(canvas(page).locator('[data-oid="o_start"]')).toHaveCSS(
    'background-color',
    rgb(WARM.tokens.color.primary),
  );
  await themeKeep(page, /Theme: Biển đêm/);
  await expect(canvas(page).locator('[data-oid="o_start"]')).toHaveCSS(
    'background-color',
    rgb(OCEAN.tokens.color.card),
  );
});

test('theme có sẵn (SPEC §7.4 bản 2.4): course mới dùng Soft Mono; đổi sang Ấm áp và bộ màu Ấm áp', async ({
  page,
}) => {
  await setup(page);
  expect((await course(page)).theme).toEqual(DEFAULT);
  expect(DEFAULT.id).toBe('soft-mono');
  expect(
    await (await objEl(page, 'Theo theme')).evaluate((el) => getComputedStyle(el).fontFamily),
  ).toContain('Inter');
  await themeKeep(page, /Theme: Ấm áp/);
  expect((await course(page)).theme.id).toBe('default');
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('color', rgb(WARM.tokens.color.ink));
  expect(
    await (await objEl(page, 'Theo theme')).evaluate((el) => getComputedStyle(el).fontFamily),
  ).toContain('Nunito');
  // Bộ màu "Ấm áp" lấy đúng màu của theme Ấm áp; "Mặc định" lấy đúng màu Soft Mono.
  await themeKeep(page, /Theme: Soft Mono/);
  await courseMenu(page, /^Ấm áp/);
  await expect(await objEl(page, 'Theo theme')).toHaveCSS('color', rgb(WARM.tokens.color.ink));
  expect((await course(page)).theme.tokens.color).toEqual(WARM.tokens.color);
  expect((await course(page)).theme.tokens.font).toEqual(DEFAULT.tokens.font);
  await courseMenu(page, /^Mặc định/);
  expect((await course(page)).theme.tokens.color).toEqual(DEFAULT.tokens.color);
});

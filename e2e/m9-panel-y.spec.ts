// Mốc 9 đợt 2 (DE-XUAT-KE-HOACH-MOC-9.md mục 1, 1.1; phương án Y): bỏ nút Cơ bản ↔ Nâng cao mà
// không mất tính năng nào. 8 trường trước đây chỉ hiện ở Nâng cao nay vẫn chỉnh được:
// - Độ đậm hiện luôn (Text, Nút, Line, Icon, Audio, Video; Nền như cũ);
// - Đầu nét hiện luôn ở Line (quick menu Line vẫn có);
// - Rộng / Cao nhỏ nhất, lớn nhất hiện luôn ở "Trong Block";
// - Viền chữ, Màu viền chữ, Bóng chữ nằm trong mục gập "Hiệu ứng chữ" (mặc định đóng) của Text, Nút.
// Dữ liệu ghi ra giữ đúng khóa cũ (cùng hàm setStyle / setSizing).
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  createCourse,
  objByName,
  objs,
  openSection,
  pickFromSplit,
  rectOf,
  selectInTree,
  tool,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu course đọc từ cửa kiểm không có kiểu */

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const panel = (page: Page) => page.getByTestId('panel');
const qm = (page: Page) => page.getByTestId('quick-menu');
const field = (page: Page, label: string) => panel(page).getByLabel(label, { exact: true });
const fillField = async (page: Page, label: string, value: string) => {
  await field(page, label).fill(value);
  await page.keyboard.press('Enter');
};
const last = async (page: Page) => (await objs(page)).at(-1);
const noToggle = (page: Page) => expect(panel(page).getByLabel('Mức thuộc tính')).toHaveCount(0);
const textObj = (name: string, x = 300, y = 300) => ({
  type: 'text',
  name,
  text: 'Chữ',
  x,
  y,
  w: 500,
  h: 120,
});

test('Text và Nút: Độ đậm hiện luôn; viền chữ, bóng chữ trong "Hiệu ứng chữ" (mặc định đóng)', async ({
  page,
}) => {
  for (const insert of [
    () => tool(page, 'Text').click(),
    () => pickFromSplit(page, 'Nút', 'Nút'),
  ]) {
    await insert();
    const o = await last(page);
    await noToggle(page);
    // Mục gập mặc định đóng (lần đầu); đã mở thì lần sau nhớ mở.
    const head = panel(page).getByRole('button', { name: 'Hiệu ứng chữ', exact: true });
    await expect(head).toBeVisible();
    await openSection(page, 'Hiệu ứng chữ');
    await fillField(page, 'Viền chữ', '4');
    await expect(field(page, 'Màu viền chữ')).toBeVisible();
    await panel(page).getByLabel('Bóng chữ').getByRole('radio', { name: 'Nhẹ' }).click();
    await fillField(page, 'Độ đậm', '0.5');
    const st = (await objs(page)).find((x: any) => x.id === o.id).style;
    expect(st).toMatchObject({ textStroke: 4, textShadow: 'soft', opacity: 0.5 });
  }
});

test('"Hiệu ứng chữ" mặc định đóng: chưa mở thì không thấy Viền chữ', async ({ page }) => {
  await tool(page, 'Text').click();
  await expect(
    panel(page).getByRole('button', { name: 'Hiệu ứng chữ', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false');
  await expect(field(page, 'Viền chữ')).toHaveCount(0);
  await expect(field(page, 'Độ đậm')).toBeVisible();
});

test('Line: Đầu nét và Độ đậm hiện luôn; quick menu Line vẫn có Đầu nét', async ({ page }) => {
  await pickFromSplit(page, 'Hình', 'Line');
  const o = await last(page);
  await noToggle(page);
  await panel(page).getByLabel('Đầu nét').getByRole('radio', { name: 'Vuông' }).click();
  await fillField(page, 'Độ đậm', '0.4');
  expect((await last(page)).id).toBe(o.id);
  expect((await last(page)).style).toMatchObject({ cap: 'butt', opacity: 0.4 });
  await expect(qm(page).locator('[data-qid="cap"]')).toHaveCount(1);
});

test('Icon, Audio, Video: Độ đậm hiện luôn và ghi đúng khóa opacity', async ({ page }) => {
  for (const [group, item] of [
    ['Nút', 'Icon'],
    ['Media', 'Audio'],
    ['Media', 'Video'],
  ] as const) {
    await pickFromSplit(page, group, item);
    await noToggle(page);
    await fillField(page, 'Độ đậm', '0.6');
    expect((await last(page)).style, item).toMatchObject({ opacity: 0.6 });
  }
});

test('con theo luồng trong Block: Rộng / Cao nhỏ nhất, lớn nhất hiện luôn', async ({ page }) => {
  await addObjects(page, [
    {
      id: 'o_b',
      name: 'Khối',
      type: 'block',
      x: 200,
      y: 200,
      w: 800,
      h: 400,
      clip: false,
      layout: {
        mode: 'flex',
        dir: 'row',
        wrap: false,
        gap: 20,
        padding: 20,
        justify: 'start',
        align: 'start',
      },
    },
    { name: 'K1', parent: 'o_b', order: 0, w: 100, h: 100, sizing: { w: 'fill', h: 'fixed' } },
  ]);
  await selectInTree(page, 'K1');
  await noToggle(page);
  for (const l of ['Rộng nhỏ nhất', 'Rộng lớn nhất', 'Cao nhỏ nhất', 'Cao lớn nhất'])
    await expect(field(page, l)).toBeVisible();
  await fillField(page, 'Rộng lớn nhất', '300');
  expect((await rectOf(page, 'K1')).w).toBe(300);
  await fillField(page, 'Cao nhỏ nhất', '250');
  expect((await objByName(page, 'K1')).sizing).toMatchObject({ max: 300, minH: 250 });
});

test('chọn nhiều Text: viền chữ, bóng chữ, Độ đậm chỉnh chung cho cả nhóm', async ({ page }) => {
  await addObjects(page, [textObj('T1', 200, 200), textObj('T2', 200, 500)]);
  await selectInTree(page, 'T1');
  await selectInTree(page, 'T2', true);
  await noToggle(page);
  await openSection(page, 'Hiệu ứng chữ');
  await fillField(page, 'Viền chữ', '3');
  await panel(page).getByLabel('Bóng chữ').getByRole('radio', { name: 'Nhẹ' }).click();
  await fillField(page, 'Độ đậm', '0.7');
  for (const n of ['T1', 'T2'])
    expect((await objByName(page, n)).style, n).toMatchObject({
      textStroke: 3,
      textShadow: 'soft',
      opacity: 0.7,
    });
});

test('các loại không có trường Nâng cao: Panel giữ đủ các hàng như cũ, không còn nút', async ({
  page,
}) => {
  await tool(page, 'Hình').click();
  await noToggle(page);
  await expect(panel(page).getByLabel('Dạng hình')).toBeVisible();
  await expect(panel(page).getByLabel('Tỉ lệ hình')).toBeVisible();

  await pickFromSplit(page, 'Hình', 'Nền');
  await noToggle(page);
  await expect(field(page, 'Màu')).toBeVisible();
  await expect(field(page, 'Độ đậm')).toBeVisible();

  await tool(page, 'Hotspot').click();
  await noToggle(page);
  await expect(panel(page).getByLabel('Dạng vùng bấm')).toBeVisible();
  await expect(field(page, 'Độ đậm')).toHaveCount(0); // như cũ: Hotspot không có Độ đậm

  await pickFromSplit(page, 'Quiz', 'Chọn một');
  await noToggle(page);
});

test('không còn khóa lưu "panel.advanced"; Panel không ghi khóa này', async ({ page }) => {
  await tool(page, 'Text').click();
  await openSection(page, 'Hiệu ứng chữ');
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.some((k) => k.includes('panel.advanced'))).toBe(false);
});

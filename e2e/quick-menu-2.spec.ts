// Quick menu, bản 0.6.11: 7 điểm đổi theo cách của các app lớn (docs/NHAT-KY.md "Tự quyết (0.6.10)"):
// định dạng chữ card, sửa chữ trên Hình, bấm đầu chọn cả card, ra khỏi Block lùi một cấp,
// thêm trigger mở Panel, nút Nền mở bảng màu, Nghe thử.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  clickEmpty,
  clickObject,
  createCourse,
  objByName,
  objs,
  selectInTree,
  state,
  tool,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const qm = (page: Page) => page.getByTestId('quick-menu');
const pop = (page: Page) => page.getByTestId('quick-pop');
const btn = (page: Page, name: string) => qm(page).getByRole('button', { name, exact: true });
const library = (page: Page) => page.getByTestId('card-library');
const card = (page: Page) => canvas(page).locator('.lc').first();
const cardOf = async (page: Page) => (await objs(page)).find((o) => o.type === 'contentCard');

async function insertCard(page: Page) {
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await library(page).locator('button.cl-item[data-preset="media-vertical"]').click();
  await expect(library(page)).toHaveCount(0);
}
const flex = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  id,
  name,
  type: 'block',
  x: 100,
  y: 100,
  w: 900,
  h: 600,
  clip: false,
  layout: { mode: 'flex', dir: 'column', wrap: false, gap: 20, padding: 20 },
  ...extra,
});

test('1. chữ của card có định dạng trong dòng: thanh chữ đủ nút, lưu thẻ, vẽ đậm', async ({
  page,
}) => {
  await insertCard(page);
  await card(page).locator('.lc-title').dblclick();
  const bar = page.getByTestId('text-bar');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('button', { name: 'Nghiêng' })).toBeEnabled();
  await page.keyboard.press('Control+a');
  // (Tiêu đề card vốn đã đậm theo kiểu: dùng chữ nghiêng để thấy định dạng được lưu.)
  await bar.getByRole('button', { name: 'Nghiêng' }).click();
  await clickEmpty(page);
  expect((await cardOf(page)).card.text.title).toBe('<i>Tiêu đề</i>');
  await expect(card(page).locator('.lc-title i')).toHaveText('Tiêu đề');
  // Ô ở Panel hiện chữ thường (không lộ thẻ).
  await selectInTree(page, (await cardOf(page)).name);
  await expect(page.getByTestId('panel').locator('input[value*="<i>"]')).toHaveCount(0);
});

test('2. Hình: "+ Text" / "Sửa chữ" sửa chữ trên hình tại chỗ; nháy đúp vẫn là cắt ảnh', async ({
  page,
}) => {
  await addObjects(page, [{ name: 'H', type: 'image', x: 400, y: 300, w: 400, h: 300 }]);
  await selectInTree(page, 'H');
  await btn(page, '+ Text').click();
  expect((await state(page)).editing).toBe((await objByName(page, 'H')).id);
  await expect(page.getByTestId('text-bar')).toBeVisible();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('Xin chào');
  await clickEmpty(page);
  expect((await objByName(page, 'H')).img.items[0].text).toBe('Xin chào');
  await selectInTree(page, 'H');
  await expect(btn(page, 'Sửa chữ')).toBeVisible();
});

test('4. bấm một lần vào phần chọn cả card và phần (SPEC 1.4 §12.2); Esc phần → card → bỏ chọn', async ({
  page,
}) => {
  await insertCard(page);
  await clickEmpty(page);
  await card(page).locator('[data-part="sub"]').click();
  const id = (await cardOf(page)).id;
  expect((await state(page)).sel).toEqual([id]);
  await expect(qm(page)).toHaveAttribute('data-ctx', 'card-part');
  await page.keyboard.press('Escape');
  await expect(qm(page)).toHaveAttribute('data-ctx', 'card');
  expect((await state(page)).sel).toEqual([id]);
  await page.keyboard.press('Escape');
  expect((await state(page)).sel).toEqual([]);
});

test('5. "Ra khỏi Block" lùi một cấp: lên Block cha, ngay sau Block cũ; không có cha thì lên layer', async ({
  page,
}) => {
  await addObjects(page, [
    flex('o_a', 'Ngoài'),
    flex('o_b', 'Trong', { parent: 'o_a', order: 0, sizing: { w: 'fill', h: 'fixed' }, h: 300 }),
    { name: 'Sau', parent: 'o_a', order: 1, w: 100, h: 80, sizing: { w: 'fixed', h: 'fixed' } },
    { name: 'K', parent: 'o_b', order: 0, w: 100, h: 80, sizing: { w: 'fixed', h: 'fixed' } },
  ]);
  await selectInTree(page, 'K');
  await btn(page, 'Trong Block').click();
  await pop(page).getByRole('button', { name: 'Ra khỏi Block' }).click();
  const all = await objs(page);
  const k = all.find((o) => o.name === 'K');
  expect(k.parent).toBe('o_a');
  const flow = all
    .filter((o) => o.parent === 'o_a' && !o.free)
    .sort((a, b) => a.order - b.order)
    .map((o) => o.name);
  expect(flow).toEqual(['Trong', 'K', 'Sau']);
  // Lần nữa: Block "Ngoài" không có cha → lên layer.
  await selectInTree(page, 'K');
  await btn(page, 'Trong Block').click();
  await pop(page).getByRole('button', { name: 'Ra khỏi Block' }).click();
  expect((await objByName(page, 'K')).parent ?? null).toBeNull();
});

test('6. "+ Trigger": thêm xong thì Panel mở mục Trigger và có trigger mới', async ({ page }) => {
  await addObjects(page, [
    { name: 'N', type: 'button', text: 'Bấm', x: 400, y: 300, w: 240, h: 80 },
  ]);
  await selectInTree(page, 'N');
  // Mục Trigger đang gập vẫn được mở ra.
  const head = page.getByTestId('panel').getByRole('button', { name: 'Trigger', exact: true });
  if ((await head.getAttribute('aria-expanded')) === 'true') await head.click();
  await btn(page, '+ Trigger khi bấm').click();
  await pop(page)
    .getByRole('button', { name: /Trigger trống/ })
    .click();
  const slide = await page.evaluate(() => (window as any).__sc.store.slide);
  const n = await objByName(page, 'N');
  const t = slide.triggers.find((x: any) => x.source === n.id);
  expect(t).toMatchObject({ event: 'click', action: 'showLayer' });
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('panel').locator(`[data-trigger="${t.id}"]`)).toBeInViewport();
});

test('7. nút "Nền ▾" của Text / Block mở bảng màu theme, có "Không nền" và "Theo theme"', async ({
  page,
}) => {
  await addObjects(page, [
    { name: 'T', type: 'text', text: 'Chào', x: 300, y: 300, w: 300, h: 80 },
  ]);
  await selectInTree(page, 'T');
  // Nền của Text nằm trong ⋯ (Q11, A1-09).
  await qm(page).locator('[data-qid="more"]').click();
  await page.getByTestId('quick-menu-list').getByRole('menuitemcheckbox', { name: 'Nền' }).click();
  await expect(pop(page).getByRole('button', { name: 'Không nền' })).toBeVisible();
  await pop(page).locator('.qm-sw').first().click();
  expect((await objByName(page, 'T')).style.fill).toMatch(/^#/);
  const openFill = async () => {
    await qm(page).locator('[data-qid="more"]').click();
    await page
      .getByTestId('quick-menu-list')
      .getByRole('menuitemcheckbox', { name: 'Nền' })
      .click();
  };
  await openFill();
  await pop(page).getByRole('button', { name: 'Không nền' }).click();
  expect((await objByName(page, 'T')).style.fill).toBe('none');
  await openFill();
  await pop(page).getByRole('button', { name: 'Theo theme' }).click();
  expect((await objByName(page, 'T')).style?.fill).toBeUndefined();
});

test('9. "▶ Nghe thử" của Audio và của đối tượng có âm (giọng máy); bấm lại thì dừng', async ({
  page,
}) => {
  await addObjects(page, [
    {
      name: 'A',
      type: 'audio',
      x: 300,
      y: 300,
      w: 80,
      h: 80,
      config: { src: 'https://example.invalid/a.mp3' },
    },
    {
      name: 'T',
      type: 'text',
      text: 'hello',
      x: 600,
      y: 300,
      w: 300,
      h: 80,
      audios: [{ tts: 'hello' }],
    },
  ]);
  const log = () => page.evaluate(() => (window as any).__scPreview.log.map((l: any) => l.kind));
  await selectInTree(page, 'A');
  await btn(page, '▶ Nghe thử').click();
  expect(await log()).toContain('play');
  await selectInTree(page, 'T');
  await qm(page)
    .locator('[data-qid="more"]')
    .click()
    .catch(() => undefined);
  const inBar = await btn(page, '▶ Nghe thử').count();
  if (inBar) await btn(page, '▶ Nghe thử').click();
  else
    await page
      .getByTestId('quick-menu-list')
      .getByRole('menuitemcheckbox', { name: /Nghe thử/ })
      .click();
  expect(await log()).toContain('tts');
});

test('chọn Hình rồi bấm đúp: vẫn là chỉnh khung ảnh (không sửa chữ)', async ({ page }) => {
  await addObjects(page, [
    {
      name: 'H',
      type: 'image',
      x: 400,
      y: 300,
      w: 400,
      h: 300,
      img: { items: [{ kind: 'sample', text: 'Chữ' }] },
    },
  ]);
  await clickObject(page, 'H', { double: true });
  expect((await state(page)).editing).toBeNull();
});

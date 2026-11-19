// Mốc 10 đợt 2 (0.10.5; DE-XUAT-KE-HOACH-MOC-10.md mục 10 đợt 2, Q2, Q3, T5): ô thay của mẫu.
// Lưu Mẫu của tôi: app đề xuất ô thay, người dùng bỏ tích. Chèn mẫu có ô thay: hộp "Điền nội dung"
// (Tab đi tiếp, Enter ô cuối = Xong, "Bỏ qua" giữ nội dung mẫu), một bước hoàn tác; Panel "Nội dung mẫu".
import { expect, test, type Page } from './fixtures';
import { confirmIn, createCourse, dialog, objs, tool } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const library = (page: Page) => page.getByTestId('template-library');
const panel = (page: Page) => page.getByTestId('panel');
const cards = async (page: Page) => (await objs(page)).filter((o: any) => o.type === 'contentCard');
const myRows = (page: Page): Promise<any[]> =>
  page.evaluate(async () => {
    const t = (window as any).__sc.templates;
    await t.ready;
    return t.storage.list();
  });

async function insertMediaCard(page: Page) {
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await library(page).locator('button.cl-item[data-preset="media-vertical"]').click();
  await expect(library(page)).toHaveCount(0);
}
/** Lưu card đang chọn thành mẫu, chỉ giữ tích các ô thay có nhãn trong `keep`. */
async function saveWithSlots(page: Page, name: string, keep: string[]) {
  await panel(page).getByRole('button', { name: 'Lưu vào Mẫu của tôi' }).click();
  const dlg = dialog(page);
  await dlg.getByRole('textbox', { name: 'Tên mẫu' }).fill(name);
  const boxes = dlg.getByRole('group', { name: 'Ô thay' }).getByRole('checkbox');
  const n = await boxes.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const label = (await boxes.nth(i).locator('xpath=..').innerText()).trim();
    await expect(boxes.nth(i)).toBeChecked();
    if (!keep.includes(label)) await boxes.nth(i).uncheck();
  }
  await confirmIn(page, 'Lưu');
}
async function openMine(page: Page, id: string) {
  await tool(page, 'Content Card').click();
  await library(page)
    .getByRole('tab', { name: /^Mẫu của tôi/ })
    .click();
  await library(page).locator(`[data-template="${id}"]`).click();
}

test('lưu mẫu: app đề xuất ô thay, bỏ tích thì không lưu ô đó', async ({ page }) => {
  await createCourse(page, 'Course A');
  await insertMediaCard(page);
  await saveWithSlots(page, 'Thẻ con vật', ['Tiêu đề', 'Mô tả']);
  const [row] = await myRows(page);
  expect(row.slots.map((s: any) => [s.label, s.kind, s.target.field])).toEqual([
    ['Tiêu đề', 'text', 'card.text.title'],
    ['Mô tả', 'text', 'card.text.sub'],
  ]);
  const c = (await cards(page))[0];
  expect(row.slots.every((s: any) => s.target.obj === c.id)).toBe(true);
  // Mẫu trong course cũng có ô thay.
  const course = await page.evaluate(() => (window as any).__sc.store.course);
  expect(course.templates[0].slots).toHaveLength(2);
});

test('chèn mẫu có ô thay: điền bằng bàn phím, một bước hoàn tác; Bỏ qua giữ nội dung; Thôi không chèn', async ({
  page,
}) => {
  await createCourse(page, 'Course A');
  await insertMediaCard(page);
  await saveWithSlots(page, 'Thẻ', ['Tiêu đề', 'Mô tả']);
  const [row] = await myRows(page);
  const root0 = (await cards(page))[0].id;
  const added = async () => (await cards(page)).filter((o: any) => o.id !== root0);

  // Điền: ô đầu được chọn sẵn; Enter ở ô giữa sang ô sau; Enter ở ô cuối = Xong.
  await openMine(page, row.id);
  const dlg = dialog(page);
  await expect(dlg.getByRole('heading')).toHaveText('Điền nội dung: Thẻ');
  const title = dlg.getByRole('textbox', { name: 'Tiêu đề' });
  const sub = dlg.getByRole('textbox', { name: 'Mô tả' });
  await expect(title).toBeFocused();
  await expect(title).toHaveValue('Tiêu đề');
  await title.fill('Con mèo');
  await page.keyboard.press('Enter');
  await expect(sub).toBeFocused();
  await sub.fill('Mèo kêu meo meo');
  await page.keyboard.press('Enter');
  await expect(dlg).toHaveCount(0);
  let list = await added();
  expect(list).toHaveLength(1);
  expect(list[0].card.text.title).toBe('Con mèo');
  expect(list[0].card.text.sub).toBe('Mèo kêu meo meo');
  // Đối tượng gốc của bản chèn giữ ô thay, trỏ id mới.
  expect(list[0].slots.map((s: any) => s.target.obj)).toEqual([list[0].id, list[0].id]);
  // Một bước hoàn tác bỏ cả bản chèn đã điền.
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await added()).length).toBe(0);

  // Tab đi tiếp giữa các ô.
  await openMine(page, row.id);
  await expect(title).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sub).toBeFocused();

  // Bỏ qua: giữ nội dung mẫu.
  await dlg.getByRole('button', { name: 'Bỏ qua', exact: true }).click();
  list = await added();
  expect(list).toHaveLength(1);
  expect(list[0].card.text.title).toBe('Tiêu đề');

  // Thôi: không chèn gì.
  await openMine(page, row.id);
  await dlg.getByRole('button', { name: 'Thôi', exact: true }).click();
  await expect(dlg).toHaveCount(0);
  expect(await added()).toHaveLength(1);
});

test('Panel "Nội dung mẫu": sửa lại ô thay sau khi chèn, hoàn tác được', async ({ page }) => {
  await createCourse(page, 'Course A');
  await insertMediaCard(page);
  await saveWithSlots(page, 'Thẻ', ['Tiêu đề', 'Mô tả']);
  const [row] = await myRows(page);
  await openMine(page, row.id);
  await dialog(page).getByRole('button', { name: 'Bỏ qua', exact: true }).click();
  const section = panel(page).getByTestId('template-content');
  await expect(section).toBeVisible();
  const box = section.getByRole('textbox', { name: 'Tiêu đề' });
  await expect(box).toHaveValue('Tiêu đề');
  await box.fill('Con chó');
  await box.blur();
  const id = (await cards(page)).at(-1).id;
  await expect
    .poll(async () => (await cards(page)).find((o: any) => o.id === id).card.text.title)
    .toBe('Con chó');
  await page.keyboard.press('Control+z');
  await expect
    .poll(async () => (await cards(page)).find((o: any) => o.id === id).card.text.title)
    .toBe('Tiêu đề');
  // Card không chèn từ mẫu có ô thay thì không có mục này.
  await insertMediaCard(page);
  await expect(panel(page).getByTestId('template-content')).toHaveCount(0);
});

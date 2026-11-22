// Mốc 10 đợt 3 (0.10.6; DE-XUAT-KE-HOACH-MOC-10.md mục 8.4, 10 đợt 3, T3, T6, T14): Thư viện mẫu chung.
// Cột loại, ô tìm (tên, thẻ, nội dung), lọc theo thẻ, Mẫu có sẵn (57 mẫu cũ) / Mẫu của tôi, đổi tên, gắn thẻ
// (thẻ gõ trùng khác hoa thường không sinh thẻ mới), xóa (hỏi), bàn phím, kéo thả, 3 lối vào cũ mở đã lọc.
import { expect, test, type Page } from './fixtures';
import {
  canvas,
  confirmIn,
  course,
  createCourse,
  dialog,
  objs,
  pickFromSplit,
  tool,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const lib = (page: Page) => page.getByTestId('template-library');
const items = (page: Page) => lib(page).getByTestId('lib-item');
const kindTab = (page: Page, name: string) =>
  lib(page).getByRole('tablist', { name: 'Loại' }).getByRole('tab', { name, exact: true });
const search = (page: Page) => lib(page).getByRole('searchbox', { name: 'Tìm mẫu' });
const keys = async (page: Page) =>
  (await items(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-key')))) as string[];

/** Lưu card đang chọn vào Mẫu của tôi (bỏ tích mọi ô thay để chèn lại không hỏi). */
async function saveCard(page: Page, name: string) {
  await page.getByTestId('panel').getByRole('button', { name: 'Lưu vào Mẫu của tôi' }).click();
  const dlg = dialog(page);
  await dlg.getByRole('textbox', { name: 'Tên mẫu' }).fill(name);
  const boxes = dlg.getByRole('checkbox');
  for (let i = 0; i < (await boxes.count()); i++) await boxes.nth(i).uncheck();
  await confirmIn(page, 'Lưu');
}
async function insertPreset(page: Page, preset: string) {
  await tool(page, 'Content Card').click();
  await lib(page).locator(`button.cl-item[data-preset="${preset}"]`).click();
  await expect(lib(page)).toHaveCount(0);
}

test('3 lối vào cũ mở thư viện đã lọc loại; Tất cả hiện 73 mẫu có sẵn (89 mẫu, gom 29, thêm 12 dạng trình bày, 1 mẫu bài học; 0.10.27 thêm 3 mẫu Card Đọc)', async ({
  page,
}) => {
  await createCourse(page);
  await tool(page, 'Content Card').click();
  await expect(kindTab(page, 'Content Card')).toHaveAttribute('aria-selected', 'true');
  await expect(search(page)).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(lib(page)).toHaveCount(0);

  await tool(page, 'Quiz Card').click();
  await expect(kindTab(page, 'Quiz Card')).toHaveAttribute('aria-selected', 'true');
  await lib(page).getByRole('button', { name: 'Đóng thư viện' }).click();

  await tool(page, 'Block').click();
  await expect(kindTab(page, 'Block')).toHaveAttribute('aria-selected', 'true');
  expect((await keys(page)).every((k) => k.startsWith('block:'))).toBe(true);

  await kindTab(page, 'Tất cả').click();
  const all = await keys(page);
  expect(all.filter((k) => !k.startsWith('tpl:'))).toHaveLength(73);
  for (const p of ['sys:', 'info:', 'form:', 'bt:', 'card:', 'quiz:', 'block:', 'lt:'])
    expect(
      all.some((k) => k.startsWith(p)),
      p,
    ).toBe(true);
  // Bài học (đợt 11): 1 mẫu có sẵn (Reading); chưa có Mẫu của tôi thì báo rỗng, không lỗi.
  await kindTab(page, 'Bài học').click();
  await expect(items(page)).toHaveCount(1);
  await expect(lib(page)).toContainText('Chưa có mẫu.');
});

test('tìm theo tên, nội dung, không dấu; lọc theo thẻ dạng bài', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await kindTab(page, 'Tất cả').click();
  // Tên: "Nối cặp" (Task) và các mẫu thẻ Nối cặp; gõ không dấu vẫn khớp.
  await search(page).fill('noi cap');
  const byName = await keys(page);
  expect(byName).toContain('sys:match');
  // Nội dung: câu hỏi mẫu "Which one is a cat?".
  await search(page).fill('which one is a cat');
  expect(await keys(page)).toContain('quiz:choice-abcd');
  await search(page).fill('');

  // Thanh lọc theo thẻ: Quiz Card, Dạng bài = Đúng / Sai.
  await kindTab(page, 'Quiz Card').click();
  const chip = lib(page)
    .getByRole('group', { name: 'Lọc theo thẻ' })
    .getByRole('button', { name: 'Đúng / Sai', exact: true });
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  const tf = await keys(page);
  expect(tf.length).toBeGreaterThan(0);
  expect(tf.every((k) => k.startsWith('quiz:tf'))).toBe(true);
  await chip.click();
  expect((await keys(page)).length).toBeGreaterThan(tf.length);
});

test('Mẫu của tôi: đổi tên, gắn thẻ (trùng khác hoa thường dùng lại thẻ cũ), lọc theo thẻ, xóa có hỏi', async ({
  page,
}) => {
  await createCourse(page);
  await insertPreset(page, 'media-vertical');
  await saveCard(page, 'Mẫu A');
  await insertPreset(page, 'media-vocab');
  await saveCard(page, 'Mẫu B');
  const [a, b] = (await course(page)).templates;

  await tool(page, 'Content Card').click();
  await kindTab(page, 'Tất cả').click();
  // Đổi tên.
  await lib(page).getByRole('button', { name: 'Đổi tên mẫu Mẫu A' }).click();
  await dialog(page).getByRole('textbox', { name: 'Tên mẫu' }).fill('Con vật');
  await confirmIn(page, 'Đổi tên');
  expect((await course(page)).templates[0].name).toBe('Con vật');
  await expect(lib(page).locator(`[data-template="${a.id}"]`)).toContainText('Con vật');
  // Gắn thẻ cho A, rồi gõ cùng thẻ khác hoa thường cho B: không sinh thẻ mới.
  await lib(page).getByRole('button', { name: 'Gắn thẻ mẫu Con vật' }).click();
  await dialog(page).getByLabel('Thẻ (cách nhau dấu phẩy)').fill('Unit 1, Animals');
  await confirmIn(page, 'Lưu');
  await lib(page).getByRole('button', { name: 'Gắn thẻ mẫu Mẫu B' }).click();
  await expect(dialog(page)).toContainText('Thẻ đã có: Animals, Unit 1.');
  await dialog(page).getByLabel('Thẻ (cách nhau dấu phẩy)').fill('  unit   1 ');
  await confirmIn(page, 'Lưu');
  const tpls = (await course(page)).templates;
  expect(tpls.find((t: any) => t.id === a.id).tags).toEqual([
    { group: 'free', value: 'Unit 1' },
    { group: 'free', value: 'Animals' },
  ]);
  expect(tpls.find((t: any) => t.id === b.id).tags).toEqual([{ group: 'free', value: 'Unit 1' }]);
  // Mẫu trên máy cũng đổi theo.
  const rows = await page.evaluate(async () => {
    const t = (window as any).__sc.templates;
    await t.ready;
    return t.storage.list();
  });
  expect(rows.find((r: any) => r.id === b.id).tags).toEqual([{ group: 'free', value: 'Unit 1' }]);
  // Thanh lọc chỉ có một thẻ "Unit 1"; lọc thì còn đúng hai mẫu của tôi.
  const filter = lib(page).getByRole('group', { name: 'Lọc theo thẻ' });
  await expect(filter.getByRole('button', { name: /^unit 1$/i })).toHaveCount(1);
  await filter.getByRole('button', { name: 'Unit 1', exact: true }).click();
  expect((await keys(page)).sort()).toEqual([`tpl:${a.id}`, `tpl:${b.id}`].sort());
  // Tìm theo thẻ.
  await filter.getByRole('button', { name: 'Unit 1', exact: true }).click();
  await search(page).fill('animals');
  // Tìm theo nội dung: mẫu của tôi có thẻ "animals"; mẫu Sơ đồ tư duy (mốc 10 đợt 8) cũng có chữ Animals.
  expect(await keys(page)).toContain(`tpl:${a.id}`);
  expect(await keys(page)).not.toContain(`tpl:${b.id}`);
  // Xóa có hỏi.
  await lib(page).getByRole('button', { name: 'Xóa mẫu Con vật' }).click();
  await expect(dialog(page)).toContainText('Xóa mẫu "Con vật"?');
  await confirmIn(page, 'Xóa');
  expect((await course(page)).templates.map((t: any) => t.id)).toEqual([b.id]);
});

test('bàn phím: ô tìm → Tab tới mẫu → Enter chèn; Task cần Layer Bài học', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Block').click();
  await search(page).fill('2 cột');
  await page.keyboard.press('Tab');
  await expect(items(page).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(lib(page)).toHaveCount(0);
  expect((await objs(page)).map((o: any) => o.name)).toEqual(['Block', 'Cột 1', 'Cột 2']);

  // Không có Layer Bài học: mẫu Task mờ, bấm không làm gì.
  await tool(page, 'Block').click();
  await kindTab(page, 'Task').click();
  const reading = lib(page).locator('[data-key="form:tf-ng"]');
  await expect(reading).toHaveAttribute('aria-disabled', 'true');
  await reading.click({ force: true });
  await expect(lib(page)).toBeVisible();
  await page.keyboard.press('Escape');

  // Có Layer Bài học: chèn Task từ thư viện.
  await pickFromSplit(page, 'Layer mới', 'Bài học');
  await tool(page, 'Block').click();
  await kindTab(page, 'Task').click();
  await lib(page).locator('[data-key="form:tf-ng"]').click();
  await confirmIn(page, 'Bỏ qua');
  await expect(lib(page)).toHaveCount(0);
  const layers = await page.evaluate(() => (window as any).__sc.store.slide.layers);
  expect(layers.filter((l: any) => l.kind === 'task')).toHaveLength(1);
});

test('kéo mẫu từ thư viện vào khung: chèn tại chỗ thả', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  const src = lib(page).locator('button.cl-item[data-preset="choice-abcd"]');
  const from = (await src.boundingBox())!;
  const box = (await canvas(page).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 20, from.y + from.height / 2 + 20, { steps: 4 });
  await expect(lib(page)).toBeHidden();
  await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.3, { steps: 8 });
  await page.mouse.up();
  await expect(lib(page)).toHaveCount(0);
  const quiz = (await objs(page)).find((o: any) => o.type === 'quizCard');
  expect(quiz).toBeTruthy();
  // Thả ở phần tư trái khung: tâm card lệch trái giữa khung.
  expect(quiz.x + quiz.w / 2).toBeLessThan(960);
});

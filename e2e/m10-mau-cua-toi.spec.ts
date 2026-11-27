// Mốc 10 đợt 1 (0.10.4; DE-XUAT-KE-HOACH-MOC-10.md mục 9.4, 9.5, 10): Mẫu của tôi sang IndexedDB kèm tài nguyên,
// chép mẫu cũ ở localStorage, gộp tài nguyên trùng khi chuyển course 9 → 10, course cũ mở như trước.
import { expect, test, type Page } from './fixtures';
import {
  confirmIn,
  course,
  createCourse,
  dialog,
  editCourse,
  objs,
  sampleCourse,
  tool,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

// Ảnh PNG 1×1 nhúng sẵn.
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const library = (page: Page) => page.getByTestId('template-library');
const panel = (page: Page) => page.getByTestId('panel');
const toasts = (page: Page) => page.locator('.ui-toasts');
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

test('mẫu cá nhân có ảnh: lưu vào kho trên máy, dùng ở course khác đủ ảnh, một bước hoàn tác', async ({
  page,
}) => {
  await createCourse(page, 'Course A');
  await insertMediaCard(page);
  await editCourse(
    page,
    `d.library.a_meo = { name: 'meo.png', type: 'image', src: ${JSON.stringify(PNG)} };
     for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'contentCard') o.card.media = { ...(o.card.media ?? {}), img: 'asset:a_meo' };`,
  );
  await panel(page).getByRole('button', { name: 'Lưu vào Mẫu của tôi' }).click();
  await dialog(page).getByRole('textbox').fill('Mèo của tôi');
  await confirmIn(page, 'Lưu');
  await expect(toasts(page)).toContainText('Đã lưu mẫu "Mèo của tôi"');
  // Kho trên máy giữ mẫu kèm ảnh nó trỏ tới; không còn ghi vào localStorage.
  const rows = await myRows(page);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ name: 'Mèo của tôi', kind: 'contentCard' });
  expect(Object.keys(rows[0].assets)).toEqual(['a_meo']);
  expect(rows[0].assets.a_meo).toMatchObject({
    src: PNG,
    hash: expect.stringMatching(/^[0-9a-f]{64}$/),
  });
  expect(await page.evaluate(() => localStorage.getItem('sc.templates'))).toBeNull();

  // Course khác (tải lại trang: thư viện nạp lại từ IndexedDB).
  await createCourse(page, 'Course B');
  expect(Object.keys((await course(page)).library)).toEqual([]);
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: 'Mẫu của tôi (1)' }).click();
  await library(page).locator(`[data-template="${rows[0].id}"]`).click();
  // Mẫu có ô thay: hộp "Điền nội dung"; Bỏ qua giữ nội dung mẫu (kể cả ảnh).
  await dialog(page).getByRole('button', { name: 'Bỏ qua', exact: true }).click();
  const c = await course(page);
  const card = (await objs(page)).find((o) => o.type === 'contentCard');
  const ref: string = card.card.media.img;
  expect(ref).toMatch(/^asset:/);
  expect(c.library[ref.slice(6)]).toMatchObject({ name: 'meo.png', type: 'image', src: PNG });
  // Một bước hoàn tác bỏ cả card lẫn ảnh đi kèm.
  await page.keyboard.press('Control+z');
  expect((await objs(page)).filter((o) => o.type === 'contentCard')).toHaveLength(0);
  expect(Object.keys((await course(page)).library)).toEqual([]);
});

test('chèn mẫu cá nhân hai lần: ảnh trùng nội dung chỉ lưu một lần', async ({ page }) => {
  await createCourse(page, 'Course A');
  await insertMediaCard(page);
  await editCourse(
    page,
    `d.library.a_meo = { name: 'meo.png', type: 'image', src: ${JSON.stringify(PNG)} };
     for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'contentCard') o.card.media = { ...(o.card.media ?? {}), img: 'asset:a_meo' };`,
  );
  await panel(page).getByRole('button', { name: 'Lưu vào Mẫu của tôi' }).click();
  await dialog(page).getByRole('textbox').fill('Mèo');
  await confirmIn(page, 'Lưu');
  const [row] = await myRows(page);
  await createCourse(page, 'Course B');
  // Course B đã có ảnh cùng nội dung dưới id khác.
  await editCourse(
    page,
    `d.library.a_khac = { name: 'cung-anh.png', type: 'image', src: ${JSON.stringify(PNG)} };`,
  );
  for (let i = 0; i < 2; i++) {
    await tool(page, 'Content Card').click();
    await library(page).getByRole('tab', { name: 'Mẫu của tôi (1)' }).click();
    await library(page).locator(`[data-template="${row.id}"]`).click();
    await dialog(page).getByRole('button', { name: 'Bỏ qua', exact: true }).click();
  }
  const cards = (await objs(page)).filter((o) => o.type === 'contentCard');
  expect(cards.map((o) => o.card.media.img)).toEqual(['asset:a_khac', 'asset:a_khac']);
  expect(Object.keys((await course(page)).library)).toEqual(['a_khac']);
});

test('Mẫu của tôi cũ ở localStorage chép sang kho trên máy khi mở bản mới', async ({ page }) => {
  const old = {
    id: 'tp_cu',
    name: 'Mẫu cũ',
    kind: 'contentCard',
    objects: [{ ...sampleCourse().scenes[0].slides[0].layers[0].objects[0], parent: null }],
  };
  // Đặt khóa cũ một lần (trước lần mở đầu tiên của bản mới).
  await page.addInitScript((tpl) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('sc.templates', JSON.stringify([tpl]));
  }, old);
  await createCourse(page, 'Course mới');
  const rows = await myRows(page);
  expect(rows.map((r) => r.id)).toEqual(['tp_cu']);
  expect(await page.evaluate(() => localStorage.getItem('sc.templates'))).toBeNull();
  await tool(page, 'Content Card').click();
  await expect(library(page).getByRole('tab', { name: 'Mẫu của tôi (1)' })).toBeVisible();
});

test('course bản 9: tài nguyên trùng tự gộp khi mở (báo số đã gộp); course không trùng mở như trước', async ({
  page,
}) => {
  const dup = sampleCourse();
  dup.id = 'c_dup';
  dup.title = 'Bài có ảnh trùng';
  dup.formatVersion = 9;
  for (const a of Object.values<any>(dup.library)) delete a.hash;
  dup.library.a_cat2 = { ...dup.library.a_cat, name: 'meo-ban-sao.svg' };
  const layer = dup.scenes[0].slides[0].layers[0];
  layer.objects.push({
    id: 'o_trung',
    type: 'image',
    name: 'Ảnh trùng',
    x: 10,
    y: 10,
    w: 100,
    h: 100,
    img: { items: [{ src: 'asset:a_cat2' }] },
  });
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles({
    name: 'trung.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(dup)),
  });
  await expect(toasts(page)).toContainText('Đã gộp 1 tài nguyên trùng');
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await expect(page.getByTestId('canvas')).toBeVisible();
  const c = await course(page);
  expect(c.formatVersion).toBe(12);
  expect(Object.keys(c.library).sort()).toEqual(['a_cat', 'a_dog', 'a_say']);
  const all = c.scenes.flatMap((sc: any) =>
    sc.slides.flatMap((sl: any) => sl.layers.flatMap((l: any) => l.objects)),
  );
  expect(all.find((o: any) => o.id === 'o_trung').img.items[0].src).toBe('asset:a_cat');

  // Course bản 9 không có tài nguyên trùng: mở được, nội dung giữ nguyên, chỉ thêm hash.
  const plain = sampleCourse();
  plain.id = 'c_plain';
  plain.formatVersion = 9;
  for (const a of Object.values<any>(plain.library)) delete a.hash;
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles({
    name: 'cu.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(plain)),
  });
  await expect(page.getByTestId('course-item')).toHaveCount(2);
  await expect(toasts(page)).not.toContainText('Đã gộp');
  const opened = await page.evaluate(async () => {
    const sc = (window as any).__sc;
    return sc.storage.load('c_plain');
  });
  const sample = sampleCourse();
  expect(opened.scenes).toEqual(sample.scenes);
  expect(opened.library).toEqual(sample.library);
});

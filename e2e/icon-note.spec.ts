// Đợt 0.6.18 (SPEC §3, §10.4): Icon Note trong nhóm Nút; soạn nội dung kiểu blog ở Panel
// (tiêu đề, đoạn, danh sách, định dạng, ảnh / video / audio); khi dạy bấm mở khung 3:4 hoặc toàn màn hình.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  createCourse,
  dialog,
  objByName,
  pickFromSplit,
  selectInTree,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const panel = (page: Page) => page.getByTestId('panel');
const editor = (page: Page) => page.getByTestId('note-editor');
const frame = (page: Page) => page.getByTestId('play-frame');
const player = (page: Page) => page.getByTestId('player');
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const noteOf = async (page: Page, name = 'Note') => (await objByName(page, name)).config.note;

test('thêm Icon Note từ nhóm Nút: Icon tròn có biểu tượng ghi chú, Panel có mục Note', async ({
  page,
}) => {
  await pickFromSplit(page, 'Nút', 'Icon Note');
  const o = await objByName(page, 'Note');
  expect(o).toMatchObject({ type: 'icon', w: 96, h: 96 });
  expect(o.config).toMatchObject({
    icon: 'note',
    shape: 'circle',
    note: { title: 'Ghi chú', body: '', view: 'popup' },
  });
  await expect(editor(page)).toBeVisible();
  await expect(
    panel(page).getByLabel('Mở Note ở').getByRole('radio', { name: 'Khung 3:4' }),
  ).toHaveAttribute('aria-checked', 'true');
});

test('soạn Note: tiêu đề, đoạn có chữ đậm, danh sách, đổi kiểu, đổi thứ tự, xóa có hỏi, chèn ảnh', async ({
  page,
}) => {
  await pickFromSplit(page, 'Nút', 'Icon Note');
  await panel(page).getByLabel('Tiêu đề Note').fill('Lesson tip');
  await page.keyboard.press('Enter');
  expect((await noteOf(page)).title).toBe('Lesson tip');

  await editor(page).getByRole('button', { name: '+ Đoạn' }).click();
  const b1 = editor(page).getByRole('textbox', { name: 'Khối 1' });
  await b1.click();
  await page.keyboard.type('Ask students');
  await page.keyboard.press('Control+a');
  await editor(page).getByRole('button', { name: 'Đậm' }).click();
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect.poll(async () => (await noteOf(page)).body).toBe('<p><b>Ask students</b></p>');

  await editor(page).getByRole('button', { name: '+ Danh sách' }).click();
  const b2 = editor(page).getByRole('textbox', { name: 'Khối 2' });
  await b2.click();
  await page.keyboard.type('cat');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('dog');
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect
    .poll(async () => (await noteOf(page)).body)
    .toBe('<p><b>Ask students</b></p><ul><li>cat</li><li>dog</li></ul>');

  await editor(page).getByLabel('Kiểu khối 1').selectOption('h2');
  expect((await noteOf(page)).body).toMatch(/^<h2><b>Ask students<\/b><\/h2>/);
  await editor(page).getByRole('button', { name: 'Đưa khối 2 lên' }).click();
  expect((await noteOf(page)).body).toMatch(/^<ul>/);

  await editor(page).getByTestId('note-add-image').setInputFiles({
    name: 'zoo.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await expect
    .poll(async () => (await noteOf(page)).body)
    .toMatch(/<figure data-kind="image" data-src="asset:[^"]+"><\/figure>$/);

  await editor(page).getByRole('button', { name: 'Xóa khối 3' }).click();
  await expect(dialog(page)).toContainText('Xóa ảnh khỏi Note?');
  await dialog(page).getByRole('button', { name: 'Xóa', exact: true }).click();
  expect((await noteOf(page)).body).not.toContain('figure');
  await page.keyboard.press('Control+z');
  expect((await noteOf(page)).body).toContain('figure');
});

async function noteCourse(page: Page, view: 'popup' | 'full') {
  await addObjects(page, [
    {
      id: 'o_note',
      name: 'Note',
      type: 'icon',
      x: 300,
      y: 300,
      w: 96,
      h: 96,
      config: {
        icon: 'note',
        shape: 'circle',
        note: {
          title: 'Lesson tip',
          body: '<h2>Warm-up</h2><p>Ask: <i>What animals?</i></p><ul><li>cat</li><li>dog</li></ul>',
          view,
        },
      },
    },
  ]);
  await page.getByTestId('preview-btn').click();
  await expect(player(page)).toBeVisible();
}

test('khi dạy: bấm Icon Note mở khung 3:4; toàn màn hình; Esc lùi từng tầng; bấm nền tối thì đóng', async ({
  page,
}) => {
  await noteCourse(page, 'popup');
  await frame(page).locator('[data-oid="o_note"]').click();
  const q = page.getByTestId('quick-note');
  await expect(q).toBeVisible();
  await expect(q).not.toHaveAttribute('data-full', '1');
  await expect(q.getByRole('heading', { name: 'Lesson tip' })).toBeVisible();
  await expect(q.getByRole('heading', { name: 'Warm-up' })).toBeVisible();
  await expect(q.locator('li')).toHaveText(['cat', 'dog']);
  const box = await q.locator('.lt-float__box').boundingBox();
  expect(Math.abs(box!.width / box!.height - 3 / 4)).toBeLessThan(0.02);

  await q.getByTestId('float-full').click();
  await expect(q).toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(q).not.toHaveAttribute('data-full', '1');
  await page.keyboard.press('Escape');
  await expect(q).toHaveCount(0);
  await expect(player(page)).toBeVisible();

  await frame(page).locator('[data-oid="o_note"]').click();
  await page.getByTestId('float-dim').click({ position: { x: 5, y: 5 } });
  await expect(q).toHaveCount(0);
});

test('Note đặt "Mở ở: Toàn màn hình" thì mở sẵn toàn màn hình', async ({ page }) => {
  await noteCourse(page, 'full');
  await frame(page).locator('[data-oid="o_note"]').click();
  await expect(page.getByTestId('quick-note')).toHaveAttribute('data-full', '1');
});

test('khi soạn: bấm Icon Note chỉ chọn, không mở khung', async ({ page }) => {
  await addObjects(page, [
    {
      name: 'Note',
      type: 'icon',
      x: 300,
      y: 300,
      w: 96,
      h: 96,
      config: { icon: 'note', shape: 'circle', note: { title: 'A', body: '', view: 'popup' } },
    },
  ]);
  await selectInTree(page, 'Note');
  await expect(editor(page)).toBeVisible();
  await expect(page.getByTestId('quick-note')).toHaveCount(0);
});

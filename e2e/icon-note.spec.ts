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
  expect(o).toMatchObject({ type: 'icon', w: 64, h: 64 });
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

test('soạn Note liền mạch: tiêu đề, chữ đậm, Enter ra đoạn mới, đổi kiểu, danh sách, chèn ảnh tại con trỏ, xóa có hỏi', async ({
  page,
}) => {
  await pickFromSplit(page, 'Nút', 'Icon Note');
  await panel(page).getByLabel('Tiêu đề Note').fill('Lesson tip');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await noteOf(page)).title).toBe('Lesson tip');

  // Trang trống đã có sẵn một đoạn để gõ.
  const b1 = editor(page).getByRole('textbox', { name: 'Khối 1' });
  await b1.click();
  await page.keyboard.type('Ask students');
  await page.keyboard.press('Control+a');
  await editor(page).getByRole('button', { name: 'Đậm' }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('cat');
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect
    .poll(async () => (await noteOf(page)).body)
    .toBe('<p><b>Ask students</b></p><p>cat</p>');

  // Đổi kiểu khối đang gõ thành danh sách; Enter trong danh sách là mục mới.
  const b2 = editor(page).getByRole('textbox', { name: 'Khối 2' });
  await b2.click();
  await editor(page).getByTestId('doc-list-kind').click();
  await editor(page).getByTestId('doc-list-ul').click();
  await expect.poll(async () => (await noteOf(page)).body).toMatch(/<ul><li>cat<\/li><\/ul>$/);
  await editor(page).getByRole('textbox', { name: 'Khối 2' }).click();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('dog');
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect
    .poll(async () => (await noteOf(page)).body)
    .toBe('<p><b>Ask students</b></p><ul><li>cat</li><li>dog</li></ul>');

  await editor(page).getByRole('textbox', { name: 'Khối 1' }).click();
  await editor(page).getByLabel('Kiểu khối').selectOption('h2');
  await expect
    .poll(async () => (await noteOf(page)).body)
    .toMatch(/^<h2><b>Ask students<\/b><\/h2>/);

  // Chèn ảnh tại con trỏ: giữa "Ask" và " students" thì khối được ngắt làm hai.
  await editor(page).getByRole('textbox', { name: 'Khối 1' }).click();
  await page.keyboard.press('Home');
  for (let k = 0; k < 3; k++) await page.keyboard.press('ArrowRight');
  await editor(page).getByTestId('note-add-image').setInputFiles({
    name: 'zoo.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await expect
    .poll(async () => (await noteOf(page)).body)
    .toMatch(
      /^<h2><b>Ask<\/b><\/h2><figure data-kind="image" data-src="asset:[^"]+"><\/figure><p>.*students.*<\/p><ul>/,
    );

  await editor(page).getByRole('button', { name: 'Xóa khối 2' }).click();
  await expect(dialog(page)).toContainText('Xóa ảnh khỏi Note?');
  await dialog(page).getByRole('button', { name: 'Xóa', exact: true }).click();
  await expect.poll(async () => (await noteOf(page)).body).not.toContain('figure');
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await noteOf(page)).body).toContain('figure');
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

test('khi dạy: bấm Icon Note, phóng to mở khung 3:4; toàn màn hình; Esc lùi từng tầng; bấm nền tối thì đóng', async ({
  page,
}) => {
  await noteCourse(page, 'popup');
  await frame(page).locator('[data-oid="o_note"]').click();
  // Bước một: khung nhỏ cạnh nút; phóng to mới mở khung Note.
  await page.getByTestId('note-peek-open').click();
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
  await page.getByTestId('note-peek-open').click();
  await page.getByTestId('float-dim').click({ position: { x: 5, y: 5 } });
  await expect(q).toHaveCount(0);
});

test('Note đặt "Mở ở: Toàn màn hình" thì phóng to là mở toàn màn hình', async ({ page }) => {
  await noteCourse(page, 'full');
  await frame(page).locator('[data-oid="o_note"]').click();
  await page.getByTestId('note-peek-open').click();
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

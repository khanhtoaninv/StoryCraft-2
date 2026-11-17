// Đợt 0.6.23 (kiểm tay lần 4, SPEC bản 1.4): F18 soạn Note liền mạch (Enter / Backspace, media tại
// con trỏ), F19 bấm Icon Note khi dạy ra khung nhỏ cạnh nút, phóng to mới mở khung Note.
import { expect, test, type Page } from '@playwright/test';
import { addObjects, createCourse, editCourse, objByName, pickFromSplit } from './helpers';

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
const noteOf = async (page: Page) => (await objByName(page, 'Note')).config.note;

test('F18: trang Note liền mạch: Enter ngắt đoạn, Backspace ở đầu đoạn nối lại; không còn khung riêng từng khối', async ({
  page,
}) => {
  await pickFromSplit(page, 'Nút', 'Icon Note');
  await expect(editor(page).locator('.pn-doc__block')).toHaveCount(0);
  await expect(editor(page).getByRole('button', { name: '+ Đoạn' })).toHaveCount(0);
  await editor(page).getByRole('textbox', { name: 'Khối 1' }).click();
  await page.keyboard.type('Hello world');
  for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  // Cả trang là một vùng sửa: con trỏ nằm ở đầu khối 2 (không còn tiêu điểm riêng từng khối).
  await expect
    .poll(() =>
      page.evaluate(
        () => {
          const n = window.getSelection()?.anchorNode;
          const el = n instanceof Element ? n : n?.parentElement;
          return (el?.closest('[data-block]') as HTMLElement | null)?.dataset.block;
        },
      ),
    )
    .toBe('1');
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect.poll(async () => (await noteOf(page)).body).toBe('<p>Hello</p><p> world</p>');

  await editor(page).getByRole('textbox', { name: 'Khối 2' }).click();
  await page.keyboard.press('Home');
  await page.keyboard.press('Backspace');
  await expect(editor(page).getByRole('textbox', { name: 'Khối 2' })).toHaveCount(0);
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect.poll(async () => (await noteOf(page)).body).toBe('<p>Hello world</p>');
});

test('F18: cuối trang là ảnh thì vẫn có chỗ gõ tiếp ngay dưới ảnh', async ({ page }) => {
  await pickFromSplit(page, 'Nút', 'Icon Note');
  await editor(page).getByTestId('note-add-image').setInputFiles({
    name: 'a.png',
    mimeType: 'image/png',
    buffer: PNG,
  });
  await expect.poll(async () => (await noteOf(page)).body).toMatch(/^<figure data-kind="image"/);
  const tail = editor(page).getByRole('textbox', { name: 'Khối 2' });
  await expect(tail).toBeVisible();
  await tail.click();
  await page.keyboard.type('Sau ảnh');
  await panel(page).getByLabel('Tiêu đề Note').click();
  await expect.poll(async () => (await noteOf(page)).body).toMatch(/<\/figure><p>Sau ảnh<\/p>$/);
});

async function teach(page: Page, x: number, body: string) {
  await editCourse(
    page,
    `d.library.i_a = { name: 'a.png', type: 'image', src: 'data:image/png;base64,${PNG.toString('base64')}' };`,
  );
  await addObjects(page, [
    {
      id: 'o_note',
      name: 'Note',
      type: 'icon',
      x,
      y: 300,
      w: 96,
      h: 96,
      config: { icon: 'note', shape: 'circle', note: { title: 'Lesson tip', body, view: 'popup' } },
    },
  ]);
  await page.getByTestId('preview-btn').click();
  await expect(player(page)).toBeVisible();
}

test('F19: bấm Icon Note ra khung nhỏ cạnh nút (đoạn chữ ngắn), bấm ra ngoài thì đóng, Esc cũng đóng', async ({
  page,
}) => {
  const long = 'Ask the students to name five animals they can see. '.repeat(8);
  await teach(page, 300, `<h2>Warm-up</h2><p>${long}</p>`);
  const icon = frame(page).locator('[data-oid="o_note"]');
  await icon.click();
  const peek = page.getByTestId('note-peek');
  await expect(peek).toBeVisible();
  await expect(page.getByTestId('quick-note')).toHaveCount(0);
  await expect(peek.getByRole('heading', { name: 'Lesson tip' })).toBeVisible();
  // Đoạn chữ ngắn: tiêu đề và đầu đoạn, cắt có dấu ….
  await expect(peek.getByTestId('note-peek-text')).toHaveText(/^Warm-up Ask the students.*…$/);
  // Nằm ngay bên phải nút.
  await expect(peek).toHaveAttribute('data-side', 'r');
  const a = await icon.boundingBox();
  const b = await peek.boundingBox();
  expect(b!.x).toBeGreaterThan(a!.x + a!.width - 1);
  expect(b!.x - (a!.x + a!.width)).toBeLessThan(40);

  await page.getByTestId('note-peek-out').click({ position: { x: 5, y: 5 } });
  await expect(peek).toHaveCount(0);
  await icon.click();
  await expect(peek).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(peek).toHaveCount(0);
  await expect(player(page)).toBeVisible();
});

test('F19: khối đầu là ảnh thì khung nhỏ hiện ảnh; nút ở mép phải thì khung mở sang trái; phóng to mở khung 3:4', async ({
  page,
}) => {
  await teach(page, 1700, '<figure data-kind="image" data-src="asset:i_a"></figure><p>Hi</p>');
  await frame(page).locator('[data-oid="o_note"]').click();
  const peek = page.getByTestId('note-peek');
  await expect(peek.getByTestId('note-peek-img')).toBeVisible();
  await expect(peek).toHaveAttribute('data-side', 'l');
  await page.getByTestId('note-peek-open').click();
  await expect(peek).toHaveCount(0);
  const q = page.getByTestId('quick-note');
  await expect(q).toBeVisible();
  await expect(q).not.toHaveAttribute('data-full', '1');
  // Esc: đóng hẳn (không quay lại khung nhỏ).
  await page.keyboard.press('Escape');
  await expect(q).toHaveCount(0);
  await expect(page.getByTestId('note-peek')).toHaveCount(0);
});

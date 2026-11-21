// Đợt 0.6.22 (kiểm tay lần 4, SPEC bản 1.4): D1 khoảng Quiz Card `space.md`, D2 Bố cục đáp án
// Mẫu / Dọc / Ngang, D3 khung thả bao quanh ảnh đích, F1 / F2 Nội dung chung (âm chạy như Audio theo
// khối), F3 ‹ Câu x / y ›, F11 màu nhãn Auto, F12 bấm một lần chọn card và Panel nhảy tới phần.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  createCourse,
  editCourse,
  objByName,
  objs,
  selectInTree,
  tool,
  cardPart,
  openSection,
  legacyType,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const C = JSON.parse(readFileSync('docs/theme-mac-dinh.json', 'utf8')).tokens.color;
const rgb = (hex: string) =>
  `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;
const panel = (page: Page) => page.getByTestId('panel');
const quick = (page: Page) => page.getByTestId('quick-menu');
const frame = (page: Page) => page.getByTestId('play-frame');
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

/** Tệp WAV im lặng dài `sec` giây (data URL). */
function wav(sec: number): string {
  const n = 8000 * sec;
  const b = Buffer.alloc(44 + n);
  b.write('RIFF', 0);
  b.writeUInt32LE(36 + n, 4);
  b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write('data', 36);
  b.writeUInt32LE(n, 40);
  b.fill(128, 44);
  return `data:audio/wav;base64,${b.toString('base64')}`;
}

async function insert(page: Page, tl: 'Quiz Card' | 'Content Card', preset: string) {
  await tool(page, tl).click();
  const lib = page.getByTestId('template-library');
  if (tl === 'Content Card') await lib.getByRole('tab', { name: 'Card ảnh', exact: true }).click();
  await lib.locator(`button.cl-item[data-preset="${preset}"]`).click();
  await expect(lib).toHaveCount(0);
  return (await objs(page)).at(-1) as { id: string; name: string };
}
/** Sửa dữ liệu Quiz Card đầu tiên (`q` = quiz). */
const editQuiz = (page: Page, src: string) =>
  editCourse(
    page,
    `const q = d.scenes.flatMap((s) => s.slides).flatMap((s) => s.layers)
       .flatMap((l) => l.objects).find((o) => o.type === 'quizCard').quiz; ${src}`,
  );
const state = (page: Page) => page.evaluate(() => (window as any).__sc.store.getState());
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
const cssVar = (page: Page, sel: string, name: string) =>
  canvas(page)
    .locator(sel)
    .first()
    .evaluate((el, n) => parseFloat(getComputedStyle(el).getPropertyValue(n)), name);
const gridCols = (page: Page) =>
  canvas(page)
    .locator('.lq-opts')
    .first()
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);

test('D1: khoảng giữa các phần / đáp án của Quiz Card là space.md (bằng đệm), card thường giữ card.gap', async ({
  page,
}) => {
  await insert(page, 'Quiz Card', 'choice-abcd');
  // Theme mặc định: space.md = 20 = card.pad; card.gap = 12.
  const gap = await cssVar(page, '.lq', '--lc-gap');
  const pad = await cssVar(page, '.lq', '--lc-pad');
  expect(gap).toBeCloseTo(pad, 1);
  await insert(page, 'Content Card', 'media-vertical');
  const cGap = await cssVar(page, '.lc:not(.lq)', '--lc-gap');
  const cPad = await cssVar(page, '.lc:not(.lq)', '--lc-pad');
  expect(cGap / cPad).toBeCloseTo(12 / 20, 2);
});

test('D2: Bố cục đáp án Mẫu / Dọc / Ngang; Ngang mặc định bằng số đáp án, đổi Số cột thì xuống hàng', async ({
  page,
}) => {
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await cardPart(page, 'ques');
  const lay = panel(page).getByLabel('Bố cục đáp án');
  await expect(lay.getByRole('radio', { name: 'Mẫu' })).toBeChecked();
  await expect(panel(page).getByLabel('Số cột', { exact: true })).toHaveCount(0);

  await lay.getByRole('radio', { name: 'Dọc' }).click();
  expect((await objByName(page, card.name)).quiz.optView).toEqual({ layout: 'col' });
  expect(await gridCols(page)).toBe(1);

  await lay.getByRole('radio', { name: 'Ngang' }).click();
  expect((await objByName(page, card.name)).quiz.optView).toEqual({ layout: 'row' });
  // Mặc định: 4 đáp án trên một hàng.
  await expect(panel(page).getByLabel('Số cột', { exact: true })).toHaveValue('4');
  expect(await gridCols(page)).toBe(4);
  await panel(page).getByLabel('Số cột', { exact: true }).fill('2');
  await page.keyboard.press('Enter');
  expect((await objByName(page, card.name)).quiz.optView).toEqual({ layout: 'row', cols: 2 });
  expect(await gridCols(page)).toBe(2);

  await lay.getByRole('radio', { name: 'Mẫu' }).click();
  expect((await objByName(page, card.name)).quiz.optView).toBeUndefined();
});

test('D2: dữ liệu cũ "Dọc / Lưới 3" đọc thành Dọc / Ngang 3 cột', async ({ page }) => {
  await addObjects(page, [
    {
      name: 'Chọn',
      type: 'pickOne',
      x: 300,
      y: 200,
      w: 900,
      h: 400,
      config: {
        prompt: 'Con nào là mèo?',
        options: ['Mèo', 'Chó', 'Cá', 'Gà'],
        answer: [0],
        optView: { cols: 3 },
      },
    },
  ]);
  await selectInTree(page, 'Chọn');
  await expect(
    panel(page).getByLabel('Bố cục đáp án').getByRole('radio', { name: 'Ngang' }),
  ).toBeChecked();
  await expect(panel(page).getByLabel('Số cột', { exact: true })).toHaveValue('3');
  expect(await gridCols(page)).toBe(3);
  // Quiz đối tượng không còn ô "Số cột" riêng ngoài Bố cục đáp án.
  await panel(page).getByLabel('Bố cục đáp án').getByRole('radio', { name: 'Dọc' }).click();
  await expect(panel(page).getByLabel('Số cột', { exact: true })).toHaveCount(0);
  expect(await gridCols(page)).toBe(1);
});

test('D3: ô đích là Ảnh: khung thả bao quanh ảnh; thả thẻ vào thì thẻ nằm trong khung đó', async ({
  page,
}) => {
  await editCourse(
    page,
    `d.library.i_a = { name: 'a.png', type: 'image', src: 'data:image/png;base64,${PNG.toString('base64')}' };`,
  );
  await addObjects(page, [
    {
      id: 'o_dd',
      name: 'Ghép',
      type: 'dragDrop',
      x: 200,
      y: 150,
      w: 1000,
      h: 500,
      config: {
        prompt: 'Ghép',
        pairView: { target: 'img' },
        pairs: [
          { item: 'cat', target: 'mèo', targetImg: 'asset:i_a' },
          { item: 'dog', target: 'chó', targetImg: 'asset:i_a' },
        ],
      },
    },
  ]);
  // Ảnh đích nằm trong khung thả (không đứng cạnh).
  await expect(canvas(page).locator('.lq-slot--pic > .lq-zone__img')).toHaveCount(2);
  await expect(canvas(page).locator('.lq-zone > .lq-zone__img')).toHaveCount(0);

  await preview(page);
  const q = frame(page).locator('[data-oid="o_dd"]');
  await q.locator('.lq-bank .lq-chip').first().click();
  await q.locator('.lq-slot--pic').first().click();
  await expect(q.locator('.lq-slot--pic').first().locator('.lq-chip')).toHaveCount(1);
});

test('F1 / F2: Nội dung chung bật ở mục Phần; chữ, ảnh, âm; âm chung chạy như Audio theo khối', async ({
  page,
}) => {
  await legacyType(page);
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await expect(canvas(page).getByTestId('quiz-shared')).toHaveCount(0);
  await panel(page).getByRole('switch', { name: 'Phần Nội dung chung' }).click();
  // Nội dung chung nằm ở Panel của phần (SPEC §8.5.1).
  await cardPart(page, 'shared');
  // Bật phần chưa có nội dung: khi soạn vẫn hiện khung mẫu (SPEC 1.10 §4.3).
  await expect(canvas(page).getByTestId('quiz-shared')).toHaveCount(1);
  const area = panel(page).getByLabel('Chữ chung', { exact: true });
  await area.fill('Đọc đoạn văn rồi trả lời.');
  await area.blur();
  await expect(canvas(page).getByTestId('quiz-shared')).toBeVisible();
  expect((await objByName(page, card.name)).quiz.shared).toEqual({
    text: 'Đọc đoạn văn rồi trả lời.',
  });
  await expect(canvas(page).getByTestId('quiz-shared')).toContainText('Đọc đoạn văn');
  await expect(panel(page).getByText('Ảnh chung', { exact: true })).toBeVisible();
  await expect(panel(page).getByText('Âm chung', { exact: true })).toBeVisible();
  await expect(panel(page).getByText('Video chung', { exact: true })).toBeVisible();

  await editCourse(
    page,
    `d.library.a_tom = { name: 'tom.wav', type: 'audio', src: ${JSON.stringify(wav(6))} };`,
  );
  await editQuiz(
    page,
    `q.shared.audio = 'asset:a_tom'; q.questions[0].media = { audio: 'asset:a_tom' }; q.parts = { ...(q.parts ?? {}), aud: true };`,
  );
  await preview(page);
  const shared = frame(page).getByTestId('quiz-shared');
  const btn = shared.getByRole('button', { name: 'Nghe nội dung chung' });
  await btn.click();
  const stop = shared.getByRole('button', { name: 'Dừng âm' });
  // Đồng bộ 10: đang phát thì đảo màu (không còn nền đỏ).
  await expect(stop).not.toHaveCSS('background-color', rgb(C.danger));
  await shared.locator('.lc-snd').hover();
  await expect(shared.getByTestId('audio-ctl')).toBeVisible();
  await expect(shared.getByTestId('audio-pause')).toBeVisible();
  await stop.click();
  await expect(shared.getByRole('button', { name: 'Nghe nội dung chung' })).toBeVisible();
  // Âm của câu hỏi (phần "Nút nghe" tắt sẵn ở mẫu này, bật lên) cũng chạy như vậy.
  const qBtn = frame(page).getByRole('button', { name: 'Nghe câu hỏi' });
  await qBtn.click();
  await expect(
    frame(page).locator('.lq-prompt').getByRole('button', { name: 'Dừng âm' }),
  ).toBeVisible();
});

test('F3: ‹ Câu x / y › ở Panel và quick menu đổi câu đang soạn', async ({ page }) => {
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await panel(page).getByRole('button', { name: '+ Câu' }).click();
  // ‹ › nằm ở đầu Panel cấp Câu (SPEC §8.5.1).
  await panel(page).locator('[data-question="1"]').click();
  const step = panel(page).getByTestId('question-stepper');
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Câu 2 / 2');
  await step.getByRole('button', { name: 'Câu trước' }).click();
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Câu 1 / 2');
  expect((await state(page)).shown[card.id] ?? 0).toBe(0);
  await expect(step.getByRole('button', { name: 'Câu trước' })).toBeDisabled();
  // Quick menu: nút ‹ › nằm hai bên ô câu.
  await quick(page).getByRole('button', { name: 'Câu sau' }).click();
  expect((await state(page)).shown[card.id]).toBe(1);
  await expect(panel(page).getByTestId('sub-title')).toHaveText('Câu 2 / 2');
  await expect(canvas(page).locator('.lq-num')).toContainText('2/2');
});

test('F11: màu nhãn Auto theo màu nhấn; chọn riêng thì đổi, Auto quay lại', async ({ page }) => {
  const card = await insert(page, 'Content Card', 'media-vertical');
  const chip = canvas(page).locator('.lc-chip:not(.lc-corner):not(.lc-dur)').first();
  await expect(chip).toHaveCSS('background-color', rgb(C.primary));
  await openSection(page, 'Kiểu');
  const field = panel(page).getByRole('button', { name: 'Màu nhãn', exact: true });
  await expect(field).toContainText('Auto');
  await field.click();
  await panel(page).getByRole('button', { name: 'Màu theme secondary' }).click();
  expect((await objByName(page, card.name)).card.look.labelColor).toBe(C.secondary.toUpperCase());
  await expect(chip).toHaveCSS('background-color', rgb(C.secondary));
  await expect(chip).toHaveCSS('color', rgb(C.onSecondary));
  await field.click();
  await panel(page).getByRole('button', { name: 'Auto', exact: true }).click();
  expect((await objByName(page, card.name)).card.look.labelColor).toBeUndefined();
  await expect(chip).toHaveCSS('background-color', rgb(C.primary));
});

test('F12: bấm một lần vào phần của card chưa chọn: chọn card và Panel nhảy tới ô của phần', async ({
  page,
}) => {
  const card = await insert(page, 'Quiz Card', 'choice-abcd');
  await page.keyboard.press('Escape');
  await canvas(page).click({ position: { x: 5, y: 5 } });
  await expect.poll(async () => (await state(page)).sel).toEqual([]);
  await canvas(page).locator(`[data-oid="${card.id}"] .lq-head .lc-chip`).click();
  const st = await state(page);
  expect(st.sel).toEqual([card.id]);
  expect(st.part).toBe('chip');
  await expect(panel(page).getByLabel('Nhãn', { exact: true })).toBeInViewport();

  const cc = await insert(page, 'Content Card', 'media-vertical');
  await canvas(page).click({ position: { x: 5, y: 5 } });
  await expect.poll(async () => (await state(page)).sel).toEqual([]);
  await canvas(page).locator(`[data-oid="${cc.id}"] [data-part="title"]`).first().click();
  const st2 = await state(page);
  expect(st2.sel).toEqual([cc.id]);
  expect(st2.part).toBe('title');
  await expect(panel(page).locator('[data-part-fields="title"]')).toBeVisible();
});

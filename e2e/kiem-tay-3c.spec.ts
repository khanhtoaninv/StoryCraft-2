// Đợt 0.6.15 (mục 14 của kiểm tay lần 3, "Tùy biến Khối Quiz"): C1 khung ảnh câu hỏi của Quiz Card,
// A kiểu nội dung đáp án "Chọn một / Chọn nhiều", B kéo thả bên chữ / ảnh, C2 bố trí bên trong
// Quiz đối tượng.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  cardPart,
  createCourse,
  objByName,
  objs,
  openSection,
  selectInTree,
  tool,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu course đọc từ cửa kiểm không có kiểu */

const panel = (page: Page) => page.getByTestId('panel');
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const png = (name = 'hinh.png') => ({ name, mimeType: 'image/png', buffer: PNG });
async function quizCard(page: Page, preset = 'choice-abcd') {
  await tool(page, 'Quiz Card').click();
  await page.getByTestId('card-library').locator(`button.cl-item[data-preset="${preset}"]`).click();
  return (await objs(page))[0].name as string;
}

test('C1: Quiz Card có ô "Khung ảnh (%)"; đặt thì ảnh câu hỏi bỏ mức chặn 38 %', async ({
  page,
}) => {
  const name = await quizCard(page);
  await expect(canvas(page).locator('.lq[data-media-h]')).toHaveCount(0);
  await openSection(page, 'Kiểu');
  await panel(page).getByLabel('Khung ảnh (%)', { exact: true }).fill('60');
  await page.keyboard.press('Enter');
  expect((await objByName(page, name)).quiz.look.mediaPct).toBe(60);
  await expect(canvas(page).locator('.lq[data-media-h]')).toHaveCount(1);
});

test('A: Quiz Card: chọn kiểu nội dung đáp án và bố cục lưới', async ({ page }) => {
  const name = await quizCard(page);
  await cardPart(page, 'ques');
  await panel(page).getByLabel('Nội dung đáp án').selectOption('icon');
  // Bố cục Ngang (bản 1.4 thay "Lưới 2 / 3"): số cột 3.
  await panel(page).getByLabel('Bố cục đáp án').getByRole('radio', { name: 'Ngang' }).click();
  await panel(page).getByLabel('Số cột', { exact: true }).fill('3');
  await page.keyboard.press('Enter');
  expect((await objByName(page, name)).quiz.optView).toEqual({
    content: 'icon',
    layout: 'row',
    cols: 3,
  });
  await expect(canvas(page).locator('.lq-opts[data-content="icon"][data-cols="3"]')).toHaveCount(1);
  // Kiểu có hình: mỗi đáp án có ô hình ở Panel.
  await panel(page).getByRole('button', { name: 'Hình đáp án 1', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Icon star cho đáp án 1' }).click();
  expect((await objByName(page, name)).quiz.questions[0].options[0].icon).toBe('star');
  // Về theo mẫu: bỏ hẳn khóa.
  await panel(page).getByLabel('Nội dung đáp án').selectOption('');
  await panel(page).getByLabel('Bố cục đáp án').getByRole('radio', { name: 'Mẫu' }).click();
  expect((await objByName(page, name)).quiz.optView).toBeUndefined();
});

const pickOne = {
  name: 'Chọn',
  type: 'pickOne',
  x: 300,
  y: 200,
  w: 900,
  h: 400,
  config: { prompt: 'Con nào là mèo?', options: ['Mèo', 'Chó', 'Cá'], answer: [0] },
};

test('A: Quiz đối tượng Chọn một: kiểu "ảnh trên, chữ dưới", hình đáp án là icon', async ({
  page,
}) => {
  await addObjects(page, [pickOne]);
  await selectInTree(page, 'Chọn');
  await panel(page).getByLabel('Nội dung đáp án').selectOption('imgText');
  await panel(page).getByRole('button', { name: 'Hình đáp án 1', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Icon star cho đáp án 1' }).click();
  const c = (await objByName(page, 'Chọn')).config;
  expect(c.optView.content).toBe('imgText');
  expect(c.optPics[0]).toMatchObject({ icon: 'star', img: null, emoji: null });
  await expect(canvas(page).locator('.lq-opts[data-content="imgText"] .lq-opt__icon')).toHaveCount(
    3,
  );
});

test('B: Kéo thả: ô đích là ảnh, tải ảnh cho từng ô đích', async ({ page }) => {
  await addObjects(page, [
    {
      name: 'Ghép',
      type: 'dragDrop',
      x: 300,
      y: 200,
      w: 900,
      h: 400,
      config: {
        prompt: 'Ghép',
        pairs: [
          { item: 'cat', target: 'mèo' },
          { item: 'dog', target: 'chó' },
        ],
      },
    },
  ]);
  await selectInTree(page, 'Ghép');
  await panel(page).getByLabel('Ô đích là').getByRole('radio', { name: 'Ảnh' }).click();
  expect((await objByName(page, 'Ghép')).config.pairView).toEqual({ target: 'img' });
  await expect(canvas(page).locator('.lq-zone__img')).toHaveCount(2);
  await page.getByTestId('pair-file-pairs.0.targetImg').setInputFiles(png());
  await expect
    .poll(async () => (await objByName(page, 'Ghép')).config.pairs[0].targetImg ?? '')
    .toMatch(/^asset:/);
  // Mục kéo là ảnh: thẻ kéo hiện ảnh.
  await panel(page).getByLabel('Mục kéo là').getByRole('radio', { name: 'Ảnh' }).click();
  await expect(canvas(page).locator('.lq-chip[data-pic]')).toHaveCount(2);
});

test('C2: Quiz đối tượng: câu hỏi bên trái, căn giữa, khoảng cách; đặt lại bố trí', async ({
  page,
}) => {
  await addObjects(page, [pickOne]);
  await selectInTree(page, 'Chọn');
  await panel(page).getByLabel('Vị trí câu hỏi').getByRole('radio', { name: 'Trái' }).click();
  await panel(page).getByLabel('Căn nội dung quiz').getByRole('radio', { name: 'Giữa' }).click();
  await panel(page).getByLabel('Khoảng cách', { exact: true }).fill('30');
  await page.keyboard.press('Enter');
  expect((await objByName(page, 'Chọn')).config).toMatchObject({
    qPos: 'left',
    align: 'center',
    gap: 30,
  });
  const root = canvas(page).locator('.lq--obj');
  await expect(root).toHaveAttribute('data-qpos', 'left');
  await expect(root).toHaveAttribute('data-align', 'center');
  await panel(page).getByRole('button', { name: 'Đặt lại bố trí' }).click();
  const c = (await objByName(page, 'Chọn')).config;
  expect(c.qPos).toBeUndefined();
  expect(c.gap).toBeUndefined();
});

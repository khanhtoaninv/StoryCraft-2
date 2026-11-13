// Đợt 0.6.14 (sau kiểm tay lần 3, phần hai): mã màu cạnh tên màu theme, "Không nền" trong ô Nền
// của card, Icon trong hình tròn với cỡ XS / S / M / L, chọn được biểu tượng loa khi soạn,
// thumbnail video, ô hình đáp án "chọn hình" (ô trống + bảng chọn), khung cắt ảnh câu hỏi Quiz.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  createCourse,
  objByName,
  objs,
  pickFromSplit,
  selectInTree,
  state,
  tool,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu course đọc từ cửa kiểm không có kiểu */

const panel = (page: Page) => page.getByTestId('panel');
const cropping = (page: Page): Promise<string | null> =>
  page.evaluate(() => (window as any).__sc.store.getState().cropping);
const quick = (page: Page) => page.getByTestId('quick-menu');
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const png = (name = 'hinh.png') => ({ name, mimeType: 'image/png', buffer: PNG });
async function quizImageCard(page: Page) {
  await tool(page, 'Quiz Card').click();
  await page
    .getByTestId('card-library')
    .locator('button.cl-item[data-preset="choice-image"]')
    .click();
}

test('11: ô màu theme hiện tên kèm mã màu', async ({ page }) => {
  await addObjects(page, [{ name: 'Chữ', type: 'text', text: 'A', x: 300, y: 300, w: 300, h: 80 }]);
  await selectInTree(page, 'Chữ');
  await expect(panel(page).getByRole('button', { name: 'Màu chữ', exact: true })).toContainText(
    /· #[0-9A-F]{6}/,
  );
});

test('10: card: "Không nền" là ô gạch chéo trong bảng Nền; màu chữ có Auto', async ({ page }) => {
  await tool(page, 'Content Card').click();
  await page.getByTestId('card-library').locator('button.cl-item').first().click();
  const name = (await objs(page))[0].name;
  await panel(page).getByRole('button', { name: 'Nền', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Không nền', exact: true }).click();
  expect((await objByName(page, name)).card.look.noFill).toBe(true);
  await expect(panel(page).getByRole('button', { name: 'Nền', exact: true })).toContainText(
    'Không nền',
  );
  // Chọn lại một màu: bỏ "Không nền".
  await panel(page).getByRole('button', { name: 'Nền', exact: true }).click();
  await panel(page).getByRole('button', { name: 'Màu theme ink' }).click();
  const look = (await objByName(page, name)).card.look;
  expect(look.noFill).toBeUndefined();
  // Màu chữ chưa chỉnh riêng: Auto (tự đổi cho dễ đọc trên nền tối).
  await expect(panel(page).getByRole('button', { name: 'Màu chữ', exact: true })).toContainText(
    'Auto',
  );
});

test('15: Icon mới nằm trong hình tròn, cỡ M; đổi cỡ XS / S / M / L ở Panel', async ({ page }) => {
  await pickFromSplit(page, 'Nút', 'Icon');
  const o = (await objs(page))[0];
  expect(o).toMatchObject({ type: 'icon', w: 96, h: 96 });
  expect(o.config.shape).toBe('circle');
  await panel(page).getByLabel('Cỡ icon').getByRole('radio', { name: 'L' }).click();
  expect(await objByName(page, o.name)).toMatchObject({ w: 128, h: 128 });
  await panel(page).getByRole('switch', { name: 'Icon trong hình tròn' }).click();
  expect((await objByName(page, o.name)).config.shape).toBeUndefined();
});

test('6: bấm biểu tượng loa khi soạn thì chọn loa: quick menu riêng của âm', async ({ page }) => {
  await addObjects(page, [
    {
      id: 'o_pic',
      name: 'Hình',
      type: 'image',
      x: 300,
      y: 200,
      w: 400,
      h: 300,
      audios: [{ tts: 'Xin chào' }],
    },
  ]);
  await canvas(page).locator('[data-oid="o_pic"] > .lt-badge').click();
  await expect(quick(page)).toHaveAttribute('data-ctx', 'badge');
  expect((await state(page)).sel).toEqual(['o_pic']);
  await expect(canvas(page).locator('[data-oid="o_pic"] > .lt-badge')).toHaveAttribute(
    'data-picked',
    '1',
  );
  await expect(quick(page).getByRole('button', { name: 'Gỡ âm' })).toBeVisible();
  await quick(page).getByRole('button', { name: '← Đối tượng' }).click();
  await expect(quick(page)).toHaveAttribute('data-ctx', 'image');
});

test('7: Video: tải ảnh thumbnail ở Panel thì hiện thumbnail trên khung', async ({ page }) => {
  await addObjects(page, [
    {
      name: 'Phim',
      type: 'video',
      x: 300,
      y: 200,
      w: 640,
      h: 360,
      config: { src: 'https://example.invalid/a.mp4' },
    },
  ]);
  await selectInTree(page, 'Phim');
  await expect(panel(page).getByTestId('video-poster')).toHaveText('Khung hình đầu');
  await page.getByTestId('video-poster-file').setInputFiles(png('anh-bia.png'));
  await expect
    .poll(async () => (await objByName(page, 'Phim')).config.poster ?? '')
    .toMatch(/^asset:/);
  await expect(canvas(page).locator('.lt-video__thumb')).toHaveCount(1);
});

test('12: "chọn hình": ô chưa có hình là ô trống; chọn icon ở Panel hoặc trên ô', async ({
  page,
}) => {
  await quizImageCard(page);
  const name = (await objs(page))[0].name;
  // Về ô trống (có hỏi) để thấy hình đại diện.
  await panel(page).getByRole('button', { name: 'Hình đáp án 1', exact: true }).click();
  const menu = panel(page).getByTestId('opt-pic-menu-1');
  await menu.getByRole('button', { name: 'Icon star cho đáp án 1' }).click();
  let op = (await objByName(page, name)).quiz.questions[0].options[0];
  expect(op).toMatchObject({ icon: 'star', img: null, emoji: null });
  await expect(canvas(page).locator('.lq-opt__icon').first()).toBeVisible();
  // Trên ô: bấm card rồi bấm ô đáp án → quick menu "Hình ▾".
  const cell = canvas(page).locator('[data-opt]').nth(1);
  await cell.click();
  await cell.click();
  await expect(quick(page)).toHaveAttribute('data-ctx', 'quiz-option');
  await quick(page).getByRole('button', { name: 'Hình đáp án 2' }).click();
  await page.getByRole('button', { name: 'Icon heart cho đáp án 2' }).click();
  op = (await objByName(page, name)).quiz.questions[0].options[1];
  expect(op.icon).toBe('heart');
});

test('13: ảnh câu hỏi của Quiz Card chỉnh khung được như Hình', async ({ page }) => {
  await quizImageCard(page);
  const name = (await objs(page))[0].name;
  await page.getByTestId('quiz-img-file').setInputFiles(png());
  await expect
    .poll(async () => (await objByName(page, name)).quiz.questions[0].media?.img ?? '')
    .toMatch(/^asset:/);
  await panel(page).getByRole('button', { name: 'Chỉnh khung' }).click();
  expect(await cropping(page)).toBe((await objs(page))[0].id);
  const pic = canvas(page).locator('.lq-media');
  const b = (await pic.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.wheel(0, -100);
  await expect
    .poll(async () => (await objByName(page, name)).quiz.questions[0].media?.crop?.zoom ?? 1)
    .toBeCloseTo(1.1);
  await page.keyboard.press('Escape');
  await expect.poll(async () => await cropping(page)).toBeFalsy();
});

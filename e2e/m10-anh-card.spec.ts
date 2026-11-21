// Mốc 10 · 0.10.24 (docs/KE-HOACH-HEADER-CO-CHU-2.md mục 4, 5): ảnh của Content Card / Quiz Card phóng được khi
// dạy (bấm ảnh nội dung; nút ở góc ảnh đáp án), nút Submit chiếu cùng tỉ lệ với lúc soạn.
import { expect, test, type Page } from './fixtures';
import { canvas, createCourse, editCourse, tool } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const library = (page: Page) => page.getByTestId('template-library');
const frame = (page: Page) => page.getByTestId('play-frame');
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const IMG = `d.library.i_a = { name: 'a.png', type: 'image', src: 'data:image/png;base64,${PNG.toString('base64')}' };`;
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
async function insertCard(page: Page, form: string, preset: string) {
  await tool(page, 'Content Card').click();
  await library(page).getByRole('tab', { name: form, exact: true }).click();
  await library(page).locator(`button.cl-item[data-preset="${preset}"]`).click();
  await expect(library(page)).toHaveCount(0);
}

test('Content Card: bấm ảnh thì phóng', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await editCourse(
    page,
    `${IMG}
     for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'contentCard') o.card.media = { ...(o.card.media || {}), img: 'asset:i_a' };`,
  );
  await preview(page);
  const pic = frame(page).locator('.lc-pic[data-zoomimg="img"]').first();
  await expect(pic).toBeVisible();
  await pic.click();
  await expect(frame(page).getByTestId('zoom-view')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(frame(page).getByTestId('zoom-view')).toHaveCount(0);
});

test('Content Card: tắt "Bấm ảnh để phóng" thì ảnh không phóng', async ({ page }) => {
  await createCourse(page);
  await insertCard(page, 'Card ảnh', 'media-vertical');
  await editCourse(
    page,
    `${IMG}
     for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'contentCard') {
         o.card.media = { ...(o.card.media || {}), img: 'asset:i_a' };
         o.card.zoomImage = false;
       }`,
  );
  await preview(page);
  await expect(frame(page).locator('.lc-pic[data-zoomimg]')).toHaveCount(0);
});

test('Quiz Card: ảnh đáp án có nút phóng riêng, bấm ảnh vẫn là chọn đáp án', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await library(page).locator('button.cl-item[data-preset="choice-image"]').click();
  await editCourse(
    page,
    `${IMG}
     for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'quizCard') {
         for (const op of o.quiz.questions[0].options) op.img = 'asset:i_a';
       }`,
  );
  await preview(page);
  const answers = frame(page).locator('.lc-pic[data-zoomimg="answer"]');
  await expect(answers.first()).toBeVisible();
  // Nút phóng của ảnh đáp án mở khung xem ảnh, không chọn đáp án.
  await answers.first().hover();
  await answers.first().getByTestId('pic-zoom').click();
  await expect(frame(page).getByTestId('zoom-view')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(frame(page).getByTestId('zoom-view')).toHaveCount(0);
  await expect(frame(page).locator('.lq-opt[aria-pressed="true"], .lq-opt[data-sel]')).toHaveCount(
    0,
  );
});

// 0.10.27: ảnh đầu câu kiểm riêng ở mẫu "Chọn A B C D" (đáp án là chữ, không ảnh), bật Khung Hình, card cao đủ chỗ. Ở mẫu
// "choice-image" bốn ảnh đáp án chiếm chỗ nên card tràn và tự ẩn Khung Hình (ưu tiên thấp), làm ca cũ đỏ.
test('Quiz Card: ảnh đầu câu hỏi bấm là phóng', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await library(page).locator('button.cl-item[data-preset="choice-abcd"]').click();
  await editCourse(
    page,
    `${IMG}
     for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers)
       for (const o of l.objects) if (o.type === 'quizCard') {
         o.quiz.parts = { ...(o.quiz.parts || {}), img: true };
         o.x = 100; o.y = 0; o.w = 1200; o.h = 1060; // đủ chỗ cho ảnh, không tự ẩn khi tràn
         const q = o.quiz.questions[0];
         q.media = { ...(q.media || {}), img: 'asset:i_a' };
       }`,
  );
  await preview(page);
  const stem = frame(page).locator('.lc-pic[data-zoomimg="img"]').first();
  await expect(stem).toBeVisible();
  await stem.click();
  await expect(frame(page).getByTestId('zoom-view')).toBeVisible();
});

test('nút Submit của Quiz Card: cùng tỉ lệ so với card khi soạn và khi chiếu', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await library(page).locator('button.cl-item[data-preset="choice-abcd"]').click();
  const probe = (el: HTMLElement) => {
    const btn = el.querySelector<HTMLElement>('[data-part="check"]')!;
    const cs = getComputedStyle(btn);
    return {
      fs: parseFloat(cs.fontSize),
      fw: cs.fontWeight,
      w: btn.getBoundingClientRect().width,
      card: el.getBoundingClientRect().width,
    };
  };
  const edit = await canvas(page).locator('.lq').first().evaluate(probe);
  await preview(page);
  const play = await frame(page).locator('.lq').first().evaluate(probe);
  expect(play.fw).toBe(edit.fw);
  expect(Math.abs(play.fs - edit.fs)).toBeLessThanOrEqual(0.5);
  expect(Math.abs(play.w / play.card - edit.w / edit.card)).toBeLessThan(0.03);
});

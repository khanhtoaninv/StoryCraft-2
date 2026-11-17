// Đợt 0.6.13 (sau kiểm tay lần 3, bản 0.6.12): bài kiểm tra không lộ đáp án trước Xem lại (có nút
// bóng đèn), nút loa không nổi lên đối tượng khác, Panel Hình / Text có "+ Hình" và Âm thanh trong
// Nội dung, nhóm "Giảm chuyển động" trong menu course, con cao hơn Block thì lấp đầy chiều cao,
// Đồng cỡ, số đo khoảng cách và góc xoay, icon trên quick menu.
import { expect, test, type Page } from '@playwright/test';
import {
  addObjects,
  canvas,
  clickObject,
  createCourse,
  dragObjectBy,
  dragObjectTo,
  objByName,
  rectOf,
  selectInTree,
  toScreen,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });
test.beforeEach(async ({ page }) => createCourse(page));

const panel = (page: Page) => page.getByTestId('panel');
const quick = (page: Page) => page.getByTestId('quick-menu');
const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
const box = (name: string, x: number, y: number, w = 100, h = 100) => ({ name, x, y, w, h });

// ----- Mục 1: bài kiểm tra không lộ đáp án đúng trước Xem lại -----

const opts = [
  { id: 'a', text: 'cat', img: null, emoji: null },
  { id: 'b', text: 'dog', img: null, emoji: null },
];
const examQuiz = (extra: Record<string, unknown> = {}) => ({
  id: 'qz',
  type: 'quizCard',
  name: 'Quiz',
  x: 360,
  y: 60,
  w: 1200,
  h: 900,
  quiz: {
    form: 'choice',
    preset: 'choice-abcd',
    scale: 1.5,
    parts: { chip: true, num: true, q: true, opts: true, check: true },
    text: { chip: 'Quiz' },
    questions: [
      { id: 'q1', kind: 'one', prompt: 'Câu 1', options: opts, answer: ['a'], points: 1 },
      { id: 'q2', kind: 'one', prompt: 'Câu 2', options: opts, answer: ['b'], points: 1 },
    ],
    exam: true,
    tries: 1,
    passPct: 80,
    shuffle: false,
    feedback: { mode: 'bar', sound: false, confetti: false },
    look: {},
    ...extra,
  },
});

test('1: bài kiểm tra: chọn sai chỉ đánh dấu câu đã chọn; đáp án đúng hiện sau Xem lại', async ({
  page,
}) => {
  await addObjects(page, [examQuiz()]);
  await preview(page);
  const quiz = pobj(page, 'qz');
  await quiz.locator('[data-opt="b"]').click();
  await quiz.getByTestId('quiz-submit').click();
  await expect(quiz.locator('[data-opt="b"]')).toHaveAttribute('data-mark', 'no');
  await expect(quiz.locator('[data-opt="a"]')).not.toHaveAttribute('data-mark', /.+/);
  await expect(quiz.getByTestId('quiz-feedback')).toHaveAttribute('data-kind', 'fail');
  await expect(quiz.getByTestId('quiz-feedback')).not.toContainText('Đáp án đúng');
  // Không bật bóng đèn thì không có nút.
  await expect(quiz.getByTestId('quiz-peek')).toHaveCount(0);
  await quiz.getByTestId('quiz-next').click();
  await quiz.locator('[data-opt="a"]').click();
  await quiz.getByTestId('quiz-submit').click();
  // Xong bài nhưng chưa Xem lại: vẫn chưa lộ đáp án.
  await expect(quiz.locator('[data-opt="b"]')).not.toHaveAttribute('data-mark', /.+/);
  await quiz.getByTestId('quiz-to-summary').click();
  await quiz.getByTestId('quiz-review').click();
  // Xem lại: câu 1 hiện đáp án đúng.
  await expect(quiz.locator('[data-opt="a"]')).toHaveAttribute('data-mark', 'ok');
  await expect(quiz.locator('[data-opt="b"]')).toHaveAttribute('data-mark', 'no');
  // Làm lại: lại ẩn đáp án.
  await quiz.getByTestId('quiz-next').click();
  await quiz.getByTestId('quiz-to-summary').click();
  await quiz.getByTestId('quiz-retry').click();
  await quiz.locator('[data-opt="b"]').click();
  await quiz.getByTestId('quiz-submit').click();
  await expect(quiz.locator('[data-opt="a"]')).not.toHaveAttribute('data-mark', /.+/);
});

test('1: nút bóng đèn (bật ở Panel Chấm) hiện đáp án câu vừa làm', async ({ page }) => {
  await addObjects(page, [examQuiz()]);
  await selectInTree(page, 'Quiz');
  // 0.7.11: mục "Chấm" của Quiz Card gập sẵn; mở ra rồi bật công tắc.
  await panel(page).locator('.ui-section__head', { hasText: 'Chấm' }).click();
  await panel(page)
    .getByRole('switch', { name: /Nút bóng đèn/ })
    .click();
  expect((await objByName(page, 'Quiz')).quiz.peek).toBe(true);
  await preview(page);
  const quiz = pobj(page, 'qz');
  // Chưa làm câu thì chưa có bóng đèn.
  await expect(quiz.getByTestId('quiz-peek')).toHaveCount(0);
  await quiz.locator('[data-opt="b"]').click();
  await quiz.getByTestId('quiz-submit').click();
  await expect(quiz.locator('[data-opt="a"]')).not.toHaveAttribute('data-mark', /.+/);
  await quiz.getByTestId('quiz-peek').click();
  await expect(quiz.locator('[data-opt="a"]')).toHaveAttribute('data-mark', 'ok');
  await expect(quiz.getByTestId('quiz-peek')).toHaveCount(0);
});

// ----- Mục 2: nút loa của đối tượng dưới không nổi lên đối tượng trên -----

test('2: mỗi đối tượng là một lớp xếp chồng riêng', async ({ page }) => {
  await addObjects(page, [box('Dưới', 200, 200, 300, 200), box('Trên', 350, 250, 300, 200)]);
  const el = canvas(page).locator('.lt-obj').first();
  await expect(el).toHaveCSS('isolation', 'isolate');
});

// ----- Mục 3, 4: Panel Hình / Text -----

test('3, 4: Panel Hình có "+ Hình" ở mức Cơ bản; Âm thanh nằm trong mục Nội dung', async ({
  page,
}) => {
  await addObjects(page, [box('Hình', 300, 200, 400, 300)]);
  await selectInTree(page, 'Hình');
  await expect(panel(page).getByRole('button', { name: '+ Hình' })).toBeVisible();
  // Phần âm nằm trong mục Nội dung (sau mục Nền), không còn mục Âm thanh riêng.
  await expect(panel(page).getByTestId('item-list')).toBeVisible();
  await expect(panel(page).locator('h4', { hasText: 'Audio' })).toHaveCount(1);
  await expect(panel(page).getByTestId('audio-note')).toHaveCount(0);
  await expect(panel(page).getByTestId('item-audio-file')).toHaveCount(0);
  await panel(page).getByRole('button', { name: '+ Hình' }).click();
  expect((await objByName(page, 'Hình')).img.items).toHaveLength(2);
});

// ----- Mục 6: Giảm chuyển động có tiêu đề nhóm trong menu course -----

test('6: menu course có nhóm "Giảm chuyển động" với 3 lựa chọn', async ({ page }) => {
  await page.getByRole('button', { name: 'Menu course' }).click();
  const menu = page.getByRole('menu');
  await expect(menu.locator('.ui-menu__group', { hasText: 'Giảm chuyển động' })).toHaveCount(1);
  await expect(menu.getByRole('menuitem', { name: /^Giảm chuyển động: / })).toHaveCount(3);
  await menu.getByRole('menuitem', { name: /Giảm chuyển động: luôn giảm/ }).click();
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduce');
});

// ----- Mục 7: con cao hơn Block thì lấp đầy chiều cao -----

test('7: thả con cao hơn Block vào Block thì con lấp đầy chiều cao', async ({ page }) => {
  await addObjects(page, [
    {
      id: 'o_b',
      name: 'Khối',
      type: 'block',
      x: 200,
      y: 200,
      w: 600,
      h: 200,
      clip: false,
      layout: {
        mode: 'flex',
        dir: 'row',
        wrap: false,
        gap: 20,
        padding: 20,
        justify: 'start',
        align: 'start',
      },
    },
    box('Cao', 1100, 100, 150, 500),
  ]);
  await dragObjectTo(page, 'Cao', 400, 300);
  const o = await objByName(page, 'Cao');
  expect(o.parent).toBe('o_b');
  expect(o.sizing.h).toBe('fill');
  const b = await rectOf(page, 'Khối');
  const r = await rectOf(page, 'Cao');
  expect(r.y + r.h).toBeLessThanOrEqual(b.y + b.h + 1);
});

// ----- Mục 8: Đồng cỡ -----

test('8: Đồng cỡ: đối tượng chọn sau lấy rộng, cao của đối tượng chọn đầu; một bước hoàn tác', async ({
  page,
}) => {
  await addObjects(page, [box('A', 200, 200, 300, 150), box('B', 700, 200, 100, 100)]);
  await selectInTree(page, 'A');
  await selectInTree(page, 'B', true);
  await panel(page)
    .getByRole('button', { name: /Đồng cỡ/ })
    .click();
  expect(await objByName(page, 'B')).toMatchObject({ w: 300, h: 150, x: 700, y: 200 });
  expect(await objByName(page, 'A')).toMatchObject({ w: 300, h: 150 });
  await page.keyboard.press('Control+z');
  expect(await objByName(page, 'B')).toMatchObject({ w: 100, h: 100 });
});

// ----- Mục 9: số đo khoảng cách và góc xoay -----

test('9: kéo hít khoảng cách đều thì hiện số đo; xoay thì hiện góc so với phương ngang', async ({
  page,
}) => {
  await addObjects(page, [box('A', 200, 300), box('B', 400, 300), box('C', 900, 600)]);
  await dragObjectBy(page, 'C', -297, -300, {
    before: async () => {
      await expect(page.getByTestId('gap-value').first()).toHaveText('100');
    },
  });
  // Xoay: nắm tay xoay kéo sang phải 90°.
  await clickObject(page, 'A');
  const r = await rectOf(page, 'A');
  const h = (await page.getByTestId('handle-rotate').boundingBox())!;
  const to = await toScreen(page, r.x + r.w / 2 + 300, r.y + r.h / 2);
  await page.mouse.move(h.x + h.width / 2, h.y + h.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 6 });
  await expect(page.getByTestId('rotate-value')).toHaveText('90°');
  await page.mouse.up();
  await expect(page.getByTestId('rotate-value')).toHaveCount(0);
  expect((await objByName(page, 'A')).rot).toBe(90);
});

// ----- Mục 10: icon trên quick menu -----

test('10: hành động phổ biến trên quick menu là icon, vẫn đọc được tên đầy đủ', async ({
  page,
}) => {
  await addObjects(page, [
    { name: 'Chữ', type: 'text', text: 'Xin chào', x: 300, y: 300, w: 400, h: 100 },
  ]);
  await clickObject(page, 'Chữ');
  // Đợt dùng thử A1: thanh của Text không còn nút Sửa chữ (vào ⋯); nút Căn ngang vẽ bằng icon.
  const btn = quick(page).getByRole('button', { name: 'Căn ngang', exact: true });
  await expect(btn).toBeVisible();
  await expect(btn.locator('svg')).toHaveCount(1);
  await expect(btn).toHaveAttribute('title', /^Căn ngang/);
});

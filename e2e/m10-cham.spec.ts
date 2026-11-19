// Mốc 10 đợt 5 (0.10.8; kế hoạch mốc 10 mục 7): tùy biến câu hỏi. Chấm có biến thể + từ khóa + bỏ qua + gợi ý
// biến thể; Đúng / Sai 3 ô; ô trống chọn trong câu / sửa lỗi (Quiz Card và FreeQuiz); sắp xếp theo ký tự;
// đồng hồ Task. Mỗi tùy biến: đúng / sai đúng như khai báo.
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  cardPart,
  createCourse,
  editCourse,
  objByName,
  openSample,
  openSection,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const quiz = (page: Page, id = 'qz') => frame(page).locator(`[data-oid="${id}"]`);
const submit = (page: Page, id = 'qz') => quiz(page, id).getByTestId('quiz-submit');
const run = (page: Page, id = 'qz') =>
  page.evaluate((x) => (window as any).__scPlay.rt.run.quiz[x], id);
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}
function quizCard(q: Record<string, unknown>, preset = 'fill-type', form = 'fill') {
  return {
    id: 'qz',
    type: 'quizCard',
    name: 'Quiz',
    x: 360,
    y: 60,
    w: 1200,
    h: 900,
    quiz: {
      form,
      preset,
      layout: 'column',
      scale: 1.5,
      parts: { q: true, opts: true, check: true },
      text: {},
      questions: [{ id: 'q1', prompt: 'Câu 1', points: 1, ...q }],
      tries: 3,
      exam: false,
      passPct: 80,
      shuffle: false,
      feedback: { mode: 'bar', confetti: false },
      look: {},
    },
  };
}
async function start(page: Page, q: Record<string, unknown>, preset?: string, form?: string) {
  await createCourse(page);
  await addObjects(page, [quizCard(q, preset, form)]);
}

test('Viết: từ khóa khai báo ở Panel; gợi ý biến thể chỉ thêm khi tích', async ({ page }) => {
  await start(page, { kind: 'write', accept: ["I'm in a cave"] });
  await page.evaluate(() => (window as any).__sc.store.select(['qz']));
  await cardPart(page, 'ques');
  const p = panel(page);
  // Gợi ý biến thể: chưa tích thì chưa thêm.
  const tip = p.getByLabel('Thêm biến thể I am in a cave');
  await expect(tip).toBeVisible();
  expect((await objByName(page, 'Quiz')).quiz.questions[0].accept).toEqual(["I'm in a cave"]);
  await tip.click();
  await expect
    .poll(async () => (await objByName(page, 'Quiz')).quiz.questions[0].accept)
    .toEqual(["I'm in a cave", 'I am in a cave']);
  // Từ khóa.
  const kw = p.getByLabel('Từ khóa (mỗi dòng một nhóm, biến thể cách |)');
  await kw.fill('cave | caves\ndark');
  await kw.blur();
  await expect
    .poll(async () => (await objByName(page, 'Quiz')).quiz.questions[0].grade)
    .toEqual({ keywords: [['cave', 'caves'], ['dark']] });
  await preview(page);
  const input = quiz(page).getByRole('textbox', { name: 'Câu trả lời' });
  await input.fill('They live in caves');
  await submit(page).click();
  expect((await run(page)).qs.q1).toMatchObject({ done: false, last: 'no' });
  await input.fill('They live in dark caves');
  await submit(page).click();
  expect(await run(page)).toMatchObject({ complete: true, passed: true });
});

test('Viết: bỏ qua dấu câu và nháy cong; dữ liệu cũ chấm như trước', async ({ page }) => {
  await start(page, { kind: 'write', accept: ["It's a cat"] });
  await preview(page);
  const input = quiz(page).getByRole('textbox', { name: 'Câu trả lời' });
  await input.fill('It’s a cat!');
  await submit(page).click();
  expect((await run(page)).qs.q1.last).toBe('no');
  await page.keyboard.press('Escape');
  await editCourse(
    page,
    `d.scenes[0].slides[0].layers[0].objects.find((o) => o.id === 'qz').quiz.questions[0].grade =
       { ignore: { punct: true, quotes: true } };`,
  );
  await preview(page);
  await quiz(page).getByRole('textbox', { name: 'Câu trả lời' }).fill('It’s a cat!');
  await submit(page).click();
  expect(await run(page)).toMatchObject({ complete: true, passed: true });
});

test('Đúng / Sai 3 ô: Panel bật 3 ô, chọn Not Given; khi dạy chấm theo 3 giá trị', async ({
  page,
}) => {
  await start(
    page,
    {
      kind: 'tf',
      options: [
        { id: 'a', text: 'Cats fly.' },
        { id: 'b', text: 'Cats sing.' },
      ],
      answer: [],
    },
    'tf-list',
    'tf',
  );
  await page.evaluate(() => (window as any).__sc.store.select(['qz']));
  await cardPart(page, 'ques');
  await panel(page).getByRole('radio', { name: '3 ô (Not Given)' }).click();
  await panel(page).getByLabel('Dòng 2 đúng là').selectOption('N');
  await expect
    .poll(async () => (await objByName(page, 'Quiz')).quiz.questions[0])
    .toMatchObject({ labels: ['True', 'False', 'Not Given'], answer: ['n:b'] });
  await preview(page);
  const rows = quiz(page).locator('.lq-tf__row');
  await expect(rows.nth(0).getByRole('radio')).toHaveText(['True', 'False', 'Not Given']);
  await rows.nth(0).locator('[data-tf="F"]').click();
  await rows.nth(1).locator('[data-tf="N"]').click();
  await submit(page).click();
  await expect.poll(async () => (await run(page)).complete).toBe(true);
  expect(await run(page)).toMatchObject({ passed: true });
});

test('Điền: chọn trong câu và sửa lỗi', async ({ page }) => {
  await start(page, {
    kind: 'cloze',
    blankKind: 'choose',
    template: 'She [went|goed|goes] home.',
  });
  await preview(page);
  const sel = quiz(page).getByRole('combobox', { name: 'Chỗ trống 1' });
  await expect(sel.locator('option')).toHaveText(['…', 'goed', 'goes', 'went']);
  await sel.selectOption('goes');
  await submit(page).click();
  expect((await run(page)).qs.q1.last).toBe('no');
  await sel.selectOption('went');
  await submit(page).click();
  expect(await run(page)).toMatchObject({ complete: true, passed: true });

  await page.keyboard.press('Escape');
  await editCourse(
    page,
    `const q = d.scenes[0].slides[0].layers[0].objects.find((o) => o.id === 'qz').quiz.questions[0];
     q.blankKind = 'fix'; q.template = 'She [went|goed] home.';`,
  );
  await preview(page);
  await quiz(page)
    .getByRole('button', { name: /Chỗ sai 1: goed/ })
    .click();
  const box = quiz(page).getByRole('textbox', { name: 'Chỗ sai 1' });
  await expect(box).toBeFocused();
  await box.fill('went');
  await submit(page).click();
  expect(await run(page)).toMatchObject({ complete: true, passed: true });
});

test.describe('FreeQuiz', () => {
  const text = (name: string, t: string, y: number) => ({
    name,
    type: 'text',
    text: t,
    x: 200,
    y,
    w: 900,
    h: 120,
  });
  const fdRun = (page: Page) => run(page, 'o_fd');

  test('ô trống chọn trong câu, sửa lỗi: Panel đặt kiểu; khi dạy chấm đúng', async ({ page }) => {
    await createCourse(page);
    await addObjects(page, [
      text(
        'Câu',
        'She <span data-blank="b1">went</span> home and <span data-blank="b2">ate</span>.',
        200,
      ),
      {
        id: 'o_fd',
        name: 'FD',
        type: 'freequiz',
        x: 1500,
        y: 900,
        w: 300,
        h: 70,
        config: {
          submit: 'page',
          questions: [
            {
              id: 'f1',
              kind: 'fill',
              tries: 3,
              blanks: [
                { obj: '', blank: 'b1' },
                { obj: '', blank: 'b2' },
              ],
            },
          ],
        },
      },
    ]);
    const id = (await objByName(page, 'Câu')).id;
    await editCourse(
      page,
      `for (const b of d.scenes[0].slides[0].layers[0].objects.find((o) => o.id === 'o_fd').config.questions[0].blanks) b.obj = ${JSON.stringify(id)};`,
    );
    await page.evaluate(() => (window as any).__sc.store.select(['o_fd']));
    const p = panel(page);
    await p
      .getByRole('radiogroup', { name: 'Kiểu ô 1' })
      .getByRole('radio', { name: 'Chọn' })
      .click();
    const opts = p.getByLabel('Lựa chọn sai của ô 1 (phân cách bằng |)');
    await opts.fill('goed | goes');
    await opts.press('Enter');
    await p
      .getByRole('radiogroup', { name: 'Kiểu ô 2' })
      .getByRole('radio', { name: 'Sửa lỗi' })
      .click();
    const wrong = p.getByLabel('Từ sai hiện ra ở ô 2');
    await wrong.fill('eated');
    await wrong.press('Enter');
    await expect
      .poll(async () => (await objByName(page, 'Câu')).text)
      .toContain('data-kind="fix" data-opts="eated"');
    await preview(page);
    const sel = frame(page).getByRole('combobox', { name: 'Ô trống 1' });
    await sel.selectOption('went');
    await frame(page)
      .getByRole('button', { name: /Chỗ sai 2: eated/ })
      .click();
    await frame(page).getByRole('textbox', { name: 'Ô trống 2' }).fill('ate');
    await frame(page).getByTestId('freequiz-bar').getByTestId('freequiz-submit').click();
    expect(await fdRun(page)).toMatchObject({ complete: true, passed: true });
  });

  test('sắp xếp theo ký tự: chữ của Text xẻ thành thẻ đã xáo; bấm đúng thứ tự thì đúng', async ({
    page,
  }) => {
    await createCourse(page);
    await addObjects(page, [
      { ...text('Từ', 'cat', 200), id: 'o_word' },
      {
        id: 'o_fd',
        name: 'FD',
        type: 'freequiz',
        x: 1500,
        y: 900,
        w: 300,
        h: 70,
        config: {
          submit: 'page',
          questions: [
            { id: 'f1', kind: 'order', unit: 'char', tries: 3, items: [{ obj: 'o_word' }] },
          ],
        },
      },
    ]);
    await page.evaluate(() => (window as any).__sc.store.select(['o_fd']));
    await expect(
      panel(page)
        .getByRole('radiogroup', { name: 'Đơn vị sắp xếp' })
        .getByRole('radio', { name: 'Ký tự' }),
    ).toHaveAttribute('aria-checked', 'true');
    await preview(page);
    const tiles = frame(page).getByTestId('freequiz-tile');
    await expect(tiles).toHaveCount(3);
    for (const ch of ['c', 'a', 't'])
      await frame(page)
        .getByRole('button', { name: `Thẻ ${ch}`, exact: true })
        .click();
    await frame(page).getByTestId('freequiz-bar').getByTestId('freequiz-submit').click();
    expect(await fdRun(page)).toMatchObject({ complete: true, passed: true });
  });
});

test.describe('đồng hồ Task', () => {
  const nums = (page: Page) => frame(page).getByTestId('lesson-num');
  async function openLesson(page: Page) {
    await preview(page);
    await frame(page).locator('[data-oid="o_start"]').click();
    await expect(nums(page)).toHaveCount(4);
  }

  test('Panel bật đồng hồ; khi dạy bấm chạy, hết giờ báo "Hết giờ"', async ({ page }) => {
    await openSample(page);
    await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk1'));
    await openSection(page, 'Đồng hồ');
    await panel(page).getByRole('switch', { name: 'Đồng hồ của Task' }).click();
    const sec = panel(page).getByRole('textbox', { name: 'Số giây' });
    await sec.fill('1');
    await sec.press('Enter');
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            (window as any).__sc.store
              .getState()
              .course.scenes[0].slides[0].layers.find((l: any) => l.id === 'tk1').task.timer,
        ),
      )
      .toEqual({ sec: 1 });
    await openLesson(page);
    const timer = frame(page).getByTestId('task-timer');
    await expect(timer).toHaveAttribute('data-state', 'stop');
    await expect(timer).toContainText('0:01');
    await timer.click();
    await expect(timer).toHaveAttribute('data-state', 'end');
    await expect(timer).toContainText('Hết giờ');
    // Task không có đồng hồ thì không có nút.
    await nums(page).nth(1).click();
    await expect(frame(page).getByTestId('task-timer')).toHaveCount(0);
  });

  test('tự chạy, hết giờ sang Task kế', async ({ page }) => {
    await openSample(page);
    await editCourse(
      page,
      `d.scenes[0].slides[0].layers.find((l) => l.id === 'tk1').task.timer = { sec: 1, auto: true, onEnd: 'next' };`,
    );
    await openLesson(page);
    await expect(nums(page).nth(0)).toHaveAttribute('aria-current', 'true');
    await expect(nums(page).nth(1)).toHaveAttribute('aria-current', 'true', { timeout: 4000 });
  });
});

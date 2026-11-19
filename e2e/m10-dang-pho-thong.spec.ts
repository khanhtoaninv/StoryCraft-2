// Mốc 10 đợt 7 (0.10.10; kế hoạch mốc 10 mục 5, 6, 10 đợt 7): 20 dạng Task phổ thông có ô thay, ảnh, bố cục,
// dấu vân tay; mẫu mới slide (3), đối tượng có khối nổi (3), FreeQuiz (2). Mỗi dạng chèn + điền + chấm.
import { expect, test, type Page } from './fixtures';
import { confirmIn, createCourse, dialog, objs, openSample, tool } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const grid = (page: Page) => page.getByTestId('task-template-grid');
const lib = (page: Page) => page.getByTestId('template-library');
const run = (page: Page, id: string) =>
  page.evaluate((x) => (window as any).__scPlay.rt.run.quiz[x], id);

/** 20 dạng theo đúng thứ tự (nhãn ở lưới "+ Task" là "n. Tên"). */
const FORMS = [
  'Trắc nghiệm một đáp án',
  'Chọn nhiều đáp án',
  'Đúng / Sai / Không có thông tin',
  'Trả lời câu hỏi ngắn',
  'Nối tiêu đề với đoạn',
  'Hoàn thành ghi chú / bảng',
  'Điền chỗ trống gõ tay',
  'Điền từ trong khung',
  'Khoanh từ đúng trong câu',
  'Nối cặp',
  'Phân loại vào nhóm',
  'Tìm và sửa lỗi',
  'Viết lại / hoàn thành câu',
  'Sắp từ thành câu',
  'Sắp câu thành đoạn',
  'Sắp chữ cái thành từ',
  'Nghe và chọn hình',
  'Nghe và chép chính tả',
  'Nói theo gợi ý',
  'Viết đoạn theo đề',
];
const formLabel = (n: number) => `${n}. ${FORMS[n - 1]}`;

const tasks = (page: Page): Promise<any[]> =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    const sl = s.course.scenes.flatMap((x: any) => x.slides).find((x: any) => x.id === s.slideId);
    return sl.layers.filter((l: any) => l.kind === 'task');
  });
const lastTask = async (page: Page) => (await tasks(page)).at(-1);

/** Course mẫu, bài học slide 1, mở lưới "+ Task", chọn dạng n: hộp "Điền nội dung" hiện. */
async function pickForm(page: Page, n: number) {
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  await panel(page).getByTestId('panel-add-task').click();
  await grid(page)
    .getByRole('menuitem', { name: formLabel(n), exact: true })
    .click();
  await expect(dialog(page).getByRole('heading')).toHaveText(`Điền nội dung: ${FORMS[n - 1]}`);
}
/** Xem trước, vào bài học, mở Task vừa thêm. */
async function teach(page: Page, taskId: string) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  await frame(page).locator('[data-oid="o_start"]').click();
  await frame(page).locator(`[data-testid="lesson-num"][data-task="${taskId}"]`).click();
}

test('lưới "+ Task" có nhóm "Dạng phổ thông": 20 dạng, đủ ảnh thu nhỏ', async ({ page }) => {
  await openSample(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  await panel(page).getByTestId('panel-add-task').click();
  const forms = grid(page)
    .getByRole('group', { name: 'Dạng phổ thông' })
    .getByTestId('task-template');
  await expect(forms).toHaveCount(20);
  await expect(forms.locator('.tpl-name')).toHaveText(FORMS.map((_, i) => formLabel(i + 1)));
  await expect(forms.locator('.tpl-thumb')).toHaveCount(20);
});

test('mỗi dạng: chèn, hộp điền (Tiêu đề, Đề…), Xong; Task có khối, bố cục, ô thay; một bước hoàn tác', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await openSample(page);
  const n0 = (await tasks(page)).length;
  for (let n = 1; n <= 20; n++) {
    await pickForm(page, n);
    const dlg = dialog(page);
    await expect(dlg.getByRole('textbox', { name: 'Tiêu đề' })).toBeFocused();
    await expect(dlg.getByRole('textbox', { name: 'Đề', exact: true })).toBeVisible();
    await confirmIn(page, 'Xong');
    await expect.poll(async () => (await tasks(page)).length, formLabel(n)).toBe(n0 + 1);
    const t = await lastTask(page);
    expect(t.task.blocks.length, formLabel(n)).toBeGreaterThan(2);
    expect(t.task.layout.active, formLabel(n)).toBeTruthy();
    const root = t.objects.find((o: any) => !o.parent);
    const labels = root.slots.map((s: any) => s.label);
    expect(labels[0], formLabel(n)).toBe('Tiêu đề');
    expect(labels, formLabel(n)).toContain('Đề');
    // Mọi ô thay trỏ tới đối tượng của chính Task này.
    const ids = new Set(t.objects.map((o: any) => o.id));
    expect(
      root.slots.every((s: any) => ids.has(s.target.obj)),
      formLabel(n),
    ).toBe(true);
    // Panel có mục Bố cục.
    await expect(panel(page).getByRole('radiogroup', { name: 'Bố cục của Task' })).toBeVisible();
    await page.keyboard.press('Control+z');
    await expect.poll(async () => (await tasks(page)).length, formLabel(n)).toBe(n0);
  }
});

test('dạng 1: điền "Các câu hỏi" bằng chữ, khi dạy chấm theo đáp án mới', async ({ page }) => {
  await openSample(page);
  await pickForm(page, 1);
  await dialog(page).getByRole('textbox', { name: 'Tiêu đề' }).fill('Animals');
  await dialog(page)
    .getByRole('textbox', { name: 'Các câu hỏi' })
    .fill('Which one can fly?\ncat\n*bird\nfish');
  await confirmIn(page, 'Xong');
  const t = await lastTask(page);
  const title = t.objects.find((o: any) => o.name === 'Tiêu đề');
  expect(title.text).toBe('Animals');
  const quiz = t.objects.find((o: any) => o.type === 'quizCard');
  const [q] = quiz.quiz.questions;
  expect(quiz.quiz.questions).toHaveLength(1);
  expect(q.options.map((o: any) => o.text)).toEqual(['cat', 'bird', 'fish']);
  await teach(page, t.id);
  const card = frame(page).locator(`[data-oid="${quiz.id}"]`);
  await card.locator(`[data-opt="${q.options[0].id}"]`).click();
  await card.getByTestId('quiz-submit').click();
  expect((await run(page, quiz.id)).qs[q.id].last).toBe('no');
  await card.locator(`[data-opt="${q.options[1].id}"]`).click();
  await card.getByTestId('quiz-submit').click();
  expect(await run(page, quiz.id)).toMatchObject({ complete: true, passed: true });
});

test('dạng 9: chọn từ đúng trong câu; dạng 3: bố cục "Bài đọc trái", đổi sang Ảnh trái thì ảnh hiện', async ({
  page,
}) => {
  await openSample(page);
  await pickForm(page, 3);
  await confirmIn(page, 'Xong');
  const picker = panel(page).getByRole('radiogroup', { name: 'Bố cục của Task' });
  await expect(picker.getByRole('radio', { name: 'Bài đọc trái' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  expect((await objs(page)).find((o) => o.name === 'Ảnh').hidden).toBe(true);
  await picker.getByRole('radio', { name: 'Ảnh trái' }).click();
  expect((await objs(page)).find((o) => o.name === 'Ảnh').hidden).toBe(false);
  expect((await objs(page)).find((o) => o.name === 'Bài đọc').hidden).toBe(false);

  await pickForm(page, 9);
  await confirmIn(page, 'Xong');
  // Dạng không có bài đọc thì không có bố cục "Bài đọc trái".
  await expect(
    panel(page)
      .getByRole('radiogroup', { name: 'Bố cục của Task' })
      .getByRole('radio', { name: 'Bài đọc trái' }),
  ).toHaveCount(0);
  const t = await lastTask(page);
  const quiz = t.objects.find((o: any) => o.type === 'quizCard');
  const q = quiz.quiz.questions[0];
  await teach(page, t.id);
  const card = frame(page).locator(`[data-oid="${quiz.id}"]`);
  const sel = card.getByRole('combobox', { name: 'Chỗ trống 1' });
  await sel.selectOption('has');
  await card.getByTestId('quiz-submit').click();
  expect((await run(page, quiz.id)).qs[q.id].ok).toBe(false);
});

test('dạng 15 sắp câu theo dòng: bấm thẻ đúng thứ tự thì đạt', async ({ page }) => {
  await openSample(page);
  await pickForm(page, 15);
  await confirmIn(page, 'Xong');
  const t = await lastTask(page);
  const fq = t.objects.find((o: any) => o.type === 'freequiz');
  await teach(page, t.id);
  const lines = [
    'Tom woke up late.',
    'He ran to the bus stop.',
    'The bus had already left.',
    'So he walked to school.',
  ];
  await expect(frame(page).getByTestId('freequiz-tile')).toHaveCount(4);
  for (const l of lines)
    await frame(page)
      .getByRole('button', { name: `Thẻ ${l}`, exact: true })
      .click();
  await frame(page).getByTestId('freequiz-bar').getByTestId('freequiz-submit').click();
  expect(await run(page, fq.id)).toMatchObject({ complete: true, passed: true });
});

test('dạng 14 sắp từ thành câu: hai câu, một nút Submit chung', async ({ page }) => {
  await openSample(page);
  await pickForm(page, 14);
  await confirmIn(page, 'Xong');
  const t = await lastTask(page);
  const fq = t.objects.find((o: any) => o.type === 'freequiz');
  await teach(page, t.id);
  for (const w of [
    ...'I go to school by bike.'.split(' '),
    ...'My brother likes playing football.'.split(' '),
  ])
    await frame(page)
      .getByRole('button', { name: `Thẻ ${w}`, exact: true })
      .click();
  await frame(page).getByTestId('freequiz-bar').getByTestId('freequiz-submit').click();
  expect(await run(page, fq.id)).toMatchObject({ complete: true, passed: true });
});

test('mẫu mới: 3 slide, 5 đối tượng (khối nổi, FreeQuiz); chèn có hộp điền, một bước hoàn tác', async ({
  page,
}) => {
  await createCourse(page);
  await tool(page, 'Block').click();
  const tab = (name: string) =>
    lib(page).getByRole('tablist', { name: 'Loại' }).getByRole('tab', { name, exact: true });
  const items = lib(page).getByTestId('lib-item');
  await tab('Slide').click();
  await expect(items).toHaveCount(3);
  await tab('Đối tượng').click();
  await expect(items).toHaveCount(5);

  // Slide "Bìa bài học": slide mới ngay sau slide đang mở.
  await tab('Slide').click();
  await items.filter({ hasText: 'Bìa bài học' }).click();
  await dialog(page).getByRole('textbox', { name: 'Tên bài' }).fill('Unit 9 · Super Snacks!');
  await confirmIn(page, 'Xong');
  const slides = () =>
    page.evaluate(() => (window as any).__sc.store.getState().course.scenes[0].slides);
  await expect.poll(async () => (await slides()).length).toBe(2);
  const s2 = (await slides())[1];
  expect(s2.layers[0].objects.map((o: any) => o.name)).toEqual(['Ảnh bìa', 'Tên bài', 'Phụ đề']);
  expect(s2.layers[0].objects[1].text).toBe('Unit 9 · Super Snacks!');
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await slides()).length).toBe(1);

  // FreeQuiz Chọn một: đáp án của câu trỏ tới đúng các Text vừa chèn.
  await tool(page, 'Block').click();
  await tab('Đối tượng').click();
  await items.filter({ hasText: 'FreeQuiz Chọn một' }).click();
  await confirmIn(page, 'Xong');
  const list = await objs(page);
  const fq = list.find((o) => o.type === 'freequiz');
  const ids = list.filter((o) => o.name.startsWith('Đáp án')).map((o) => o.id);
  expect(fq.config.questions[0].options.map((r: any) => r.obj)).toEqual(ids);

  // Ảnh có nhãn nổi: Hình chế độ Block, 3 nhãn là con tự do của Hình.
  await tool(page, 'Block').click();
  await tab('Đối tượng').click();
  await items.filter({ hasText: 'Ảnh có nhãn nổi' }).click();
  await confirmIn(page, 'Xong');
  const after = await objs(page);
  const img = after.find((o) => o.type === 'image' && o.config?.blockMode);
  expect(after.filter((o) => o.parent === img.id && o.free)).toHaveLength(3);
});

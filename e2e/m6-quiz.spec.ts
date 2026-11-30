// Mốc 6 · Quiz Card và Quiz đối tượng (KE-HOACH-DUNG.md, CARD-QUIZ-CHI-TIET §3–4):
// thư viện, mọi kiểu câu đúng / sai / hết lượt, điểm, phản hồi theo theme, bàn phím, sự kiện cho trigger.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  confirmIn,
  course,
  createCourse,
  editCourse,
  objs,
  pickFromSplit,
  tool,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const DEFAULT = JSON.parse(readFileSync('docs/theme-mac-dinh.json', 'utf8'));
const OCEAN = JSON.parse(readFileSync('src/lecture/themes/ocean.json', 'utf8'));
const panel = (page: Page) => page.getByTestId('panel');
const library = (page: Page) => page.getByTestId('template-library');
const frame = (page: Page) => page.getByTestId('play-frame');
const quiz = (page: Page, id = 'qz') => frame(page).locator(`[data-oid="${id}"]`);
const feedback = (page: Page, id = 'qz') => quiz(page, id).getByTestId('quiz-feedback');
const submit = (page: Page, id = 'qz') => quiz(page, id).getByTestId('quiz-submit');
const run = (page: Page, id = 'qz') =>
  page.evaluate((x) => (window as any).__scPlay.rt.run.quiz[x], id);
const vars = (page: Page) => page.evaluate(() => (window as any).__scPlay.rt.run.vars);
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}

const OPTS = [
  { id: 'a', text: 'cat', img: null, emoji: null },
  { id: 'b', text: 'dog', img: null, emoji: null },
  { id: 'c', text: 'bird', img: null, emoji: null },
];
const PAIRS = [
  { item: 'cat', target: 'con mèo' },
  { item: 'dog', target: 'con chó' },
];
/** Quiz Card một câu (hoặc nhiều câu) đặt giữa khung. */
function quizCard(questions: Record<string, unknown>[], extra: Record<string, unknown> = {}) {
  return {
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
      layout: 'column',
      scale: 1.5,
      parts: {
        chip: true,
        num: true,
        score: true,
        q: true,
        opts: true,
        check: true,
        expl: true,
        hint: true,
      },
      text: { chip: 'Quiz' },
      questions: questions.map((q, i) => ({
        id: `q${i + 1}`,
        prompt: `Câu ${i + 1}`,
        points: 1,
        ...q,
      })),
      tries: 2,
      // Các kiểm ở tệp này kiểm chế độ luyện tập (thử lại theo lượt); chế độ bài kiểm tra kiểm ở sua-1.spec.ts.
      exam: false,
      passPct: 80,
      shuffle: false,
      feedback: { mode: 'bar', sound: true, confetti: true },
      look: {},
      ...extra,
    },
  };
}
async function start(page: Page, questions: Record<string, unknown>[], extra = {}) {
  await createCourse(page);
  await addObjects(page, [quizCard(questions, extra)]);
  await preview(page);
}
const place = async (page: Page, src: string, drop: string) => {
  await quiz(page).locator(`[data-src="${src}"]`).click();
  await quiz(page).locator(`[data-drop="${drop}"]`).click();
};

/** Mỗi kiểu câu: dữ liệu câu, cách trả lời đúng và cách trả lời sai trên giao diện. */
const KINDS: Record<
  string,
  {
    q: Record<string, unknown>;
    right: (p: Page) => Promise<void>;
    wrong: (p: Page) => Promise<void>;
  }
> = {
  one: {
    q: { kind: 'one', options: OPTS, answer: ['a'] },
    right: (p) => quiz(p).locator('[data-opt="a"]').click(),
    wrong: (p) => quiz(p).locator('[data-opt="b"]').click(),
  },
  many: {
    q: { kind: 'many', options: OPTS, answer: ['a', 'c'] },
    right: async (p) => {
      for (const id of ['a', 'c']) {
        const o = quiz(p).locator(`[data-opt="${id}"]`);
        if ((await o.getAttribute('aria-checked')) !== 'true') await o.click();
      }
      const b = quiz(p).locator('[data-opt="b"]');
      if ((await b.getAttribute('aria-checked')) === 'true') await b.click();
    },
    wrong: async (p) => {
      const b = quiz(p).locator('[data-opt="b"]');
      if ((await b.getAttribute('aria-checked')) !== 'true') await b.click();
    },
  },
  tf: {
    q: { kind: 'tf', options: [{ id: 's1', text: 'A cat can fly.' }], answer: [] },
    right: (p) => quiz(p).locator('[data-tf="F"]').click(),
    wrong: (p) => quiz(p).locator('[data-tf="T"]').click(),
  },
  underline: {
    q: { kind: 'underline', template: 'The cat [sits] here.' },
    right: async (p) => {
      const w = quiz(p).locator('[data-word="2"]');
      if ((await w.getAttribute('aria-checked')) !== 'true') await w.click();
      const bad = quiz(p).locator('[data-word="0"]');
      if ((await bad.getAttribute('aria-checked')) === 'true') await bad.click();
    },
    wrong: async (p) => {
      const bad = quiz(p).locator('[data-word="0"]');
      if ((await bad.getAttribute('aria-checked')) !== 'true') await bad.click();
    },
  },
  write: {
    q: { kind: 'write', accept: ['cat', 'a cat'] },
    right: (p) => quiz(p).getByLabel('Câu trả lời').fill(' Cat '),
    wrong: (p) => quiz(p).getByLabel('Câu trả lời').fill('dog'),
  },
  cloze: {
    q: { kind: 'cloze', template: 'A [cat/kitten] says [meow].' },
    right: async (p) => {
      await quiz(p).getByLabel('Chỗ trống 1').fill('kitten');
      await quiz(p).getByLabel('Chỗ trống 2').fill('Meow');
    },
    wrong: async (p) => {
      await quiz(p).getByLabel('Chỗ trống 1').fill('dog');
      await quiz(p).getByLabel('Chỗ trống 2').fill('meow');
    },
  },
  'dnd-pairs': {
    q: { kind: 'dnd-pairs', pairs: PAIRS },
    right: async (p) => {
      await place(p, '0', '0');
      await place(p, '1', '1');
    },
    wrong: async (p) => {
      await place(p, '0', '1');
      await place(p, '1', '0');
    },
  },
  'dnd-topbottom': {
    q: { kind: 'dnd-topbottom', pairs: PAIRS },
    right: async (p) => {
      await place(p, '0', '0');
      await place(p, '1', '1');
    },
    wrong: async (p) => {
      await place(p, '0', '1');
      await place(p, '1', '0');
    },
  },
  link: {
    q: { kind: 'link', pairs: PAIRS },
    right: async (p) => {
      await place(p, '0', '0');
      await place(p, '1', '1');
    },
    wrong: async (p) => {
      await place(p, '0', '1');
      await place(p, '1', '0');
    },
  },
  'dnd-sort': {
    q: {
      kind: 'dnd-sort',
      groups: [
        { name: 'Fruit', items: ['apple', 'pear'] },
        { name: 'Animal', items: ['cat'] },
      ],
    },
    right: async (p) => {
      await place(p, '0', '0');
      await place(p, '1', '0');
      await place(p, '2', '1');
    },
    wrong: async (p) => {
      await place(p, '0', '1');
      await place(p, '1', '0');
      await place(p, '2', '1');
    },
  },
  'dnd-words': {
    q: { kind: 'dnd-words', template: 'I like [apples] and [pears].' },
    right: async (p) => {
      await place(p, 'b0', '0');
      await place(p, 'b1', '1');
    },
    wrong: async (p) => {
      await place(p, 'b1', '0');
      await place(p, 'b0', '1');
    },
  },
};

for (const [kind, k] of Object.entries(KINDS)) {
  test(`kiểu câu ${kind}: đúng → phản hồi đúng, đủ điểm, complete`, async ({ page }) => {
    await start(page, [k.q]);
    await expect(submit(page)).toBeDisabled();
    await k.right(page);
    await submit(page).click();
    await expect(feedback(page)).toHaveText(DEFAULT.tokens.quiz.okText);
    await expect(feedback(page)).toHaveAttribute('data-kind', 'ok');
    expect(await run(page)).toMatchObject({ complete: true, score: 1, max: 1, passed: true });
    await expect(page.getByTestId('confetti')).toHaveCount(1);
  });

  test(`kiểu câu ${kind}: sai → làm lại; hết lượt → khóa câu và hiện đáp án đúng`, async ({
    page,
  }) => {
    await start(page, [k.q]);
    await k.wrong(page);
    await submit(page).click();
    await expect(feedback(page)).toHaveText(DEFAULT.tokens.quiz.noText);
    expect((await run(page)).qs.q1).toMatchObject({ tries: 1, done: false });
    // Lượt hai vẫn sai: hết lượt.
    await submit(page).click();
    await expect(feedback(page)).toHaveText(DEFAULT.tokens.quiz.failText);
    await expect(feedback(page)).toHaveAttribute('data-kind', 'fail');
    expect(await run(page)).toMatchObject({ complete: true, score: 0, passed: false });
    await expect(submit(page)).toHaveCount(0);
    // Làm lại: về trạng thái đầu rồi trả lời đúng.
    await quiz(page).getByRole('button', { name: 'Làm lại' }).click();
    expect(await run(page)).toMatchObject({ complete: false, score: 0 });
    await k.right(page);
    await submit(page).click();
    expect(await run(page)).toMatchObject({ complete: true, passed: true });
  });
}

test('hết lượt: đáp án đúng được đánh dấu, câu bị khóa', async ({ page }) => {
  await start(page, [KINDS.one.q]);
  await KINDS.one.wrong(page);
  await submit(page).click();
  await submit(page).click();
  await expect(quiz(page).locator('[data-opt="a"]')).toHaveAttribute('data-mark', 'ok');
  await expect(quiz(page).locator('[data-opt="b"]')).toHaveAttribute('data-mark', 'no');
  await expect(quiz(page).locator('[data-opt="a"]')).toBeDisabled();
  // Giải thích hiện sau khi chấm xong câu.
  await page.keyboard.press('Escape');
});

test('nhiều câu khác kiểu: lần lượt từng câu, điểm, lượt thử, kết quả đạt / chưa đạt', async ({
  page,
}) => {
  await start(page, [
    { ...KINDS.one.q, why: 'Cat = con mèo.' },
    { ...KINDS.write.q, hint: 'It says meow.' },
    KINDS.tf.q,
  ]);
  await expect(quiz(page).locator('.lq-num')).toHaveText('Câu 1/3');
  await expect(quiz(page).getByTestId('quiz-score')).toHaveText('Điểm 0/3 · Lượt 1/2');
  await KINDS.one.right(page);
  await submit(page).click();
  await expect(quiz(page).locator('.lq-why')).toHaveText('Cat = con mèo.');
  await quiz(page).getByTestId('quiz-next').click();
  await expect(quiz(page).locator('.lq-num')).toHaveText('Câu 2/3');
  // Gợi ý: bấm mới hiện.
  await expect(quiz(page).locator('.lq-hint')).toHaveCount(0);
  await quiz(page).getByRole('button', { name: 'Gợi ý' }).click();
  await expect(quiz(page).locator('.lq-hint')).toHaveText('It says meow.');
  await KINDS.write.wrong(page);
  await submit(page).click();
  await submit(page).click();
  await quiz(page).getByTestId('quiz-next').click();
  await KINDS.tf.right(page);
  await submit(page).click();
  await expect(quiz(page).getByTestId('quiz-result')).toContainText('Điểm 2/3 · Chưa đạt');
  expect(await run(page)).toMatchObject({ complete: true, score: 2, max: 3, passed: false });
});

test('bật giảm điểm theo lượt: đúng ở lượt hai được một nửa điểm', async ({ page }) => {
  await start(page, [{ ...KINDS.one.q, points: 4 }], { scoring: { decay: true } });
  await KINDS.one.wrong(page);
  await submit(page).click();
  await KINDS.one.right(page);
  await submit(page).click();
  expect(await run(page)).toMatchObject({ score: 2, max: 4, passed: false });
});

test('xáo đáp án: tắt thì giữ thứ tự soạn', async ({ page }) => {
  await start(page, [KINDS.one.q]);
  await expect(quiz(page).locator('[data-opt]')).toHaveText(['Acat', 'Bdog', 'Cbird']);
  expect((await run(page)).qs.q1.order).toEqual(['a', 'b', 'c']);
});

test('điều khiển bằng bàn phím: mũi tên chuyển đáp án, Enter chọn, không chuyển slide', async ({
  page,
}) => {
  await createCourse(page);
  await addObjects(page, [quizCard([KINDS.one.q])]);
  await preview(page);
  const slideAt = await page.getByTestId('player').getAttribute('data-slide');
  await quiz(page).locator('[data-opt="c"]').focus();
  await page.keyboard.press('ArrowUp');
  await expect(quiz(page).locator('[data-opt="b"]')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(quiz(page).locator('[data-opt="a"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(quiz(page).locator('[data-opt="a"]')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(quiz(page).locator('[data-opt="b"]')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Space');
  await submit(page).focus();
  await page.keyboard.press('Enter');
  expect(await run(page)).toMatchObject({ complete: true, passed: true });
  await expect(page.getByTestId('player')).toHaveAttribute('data-slide', slideAt!);
  // Thông báo đúng / sai cho trình đọc màn hình.
  await expect(feedback(page)).toHaveAttribute('aria-live', 'polite');
});

test('kéo thả bằng chuột: kéo thẻ vào ô đích; bấm thẻ đã đặt thì gỡ ra', async ({ page }) => {
  await start(page, [KINDS['dnd-pairs'].q]);
  for (const i of ['0', '1']) {
    const a = (await quiz(page).locator(`[data-src="${i}"]`).boundingBox())!;
    const b = (await quiz(page).locator(`[data-drop="${i}"]`).boundingBox())!;
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
    await page.mouse.down();
    await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 + 10, { steps: 3 });
    await expect(quiz(page).locator('.lq-ghost')).toHaveCount(1);
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 });
    await page.mouse.up();
    await expect(quiz(page).locator(`[data-drop="${i}"] [data-src="${i}"]`)).toHaveCount(1);
  }
  // Gỡ thẻ 0 rồi đặt lại.
  await quiz(page).locator('[data-drop="0"] [data-src="0"]').click();
  await expect(quiz(page).locator('.lq-bank [data-src="0"]')).toHaveCount(1);
  await expect(submit(page)).toBeDisabled();
  await place(page, '0', '0');
  await submit(page).click();
  expect(await run(page)).toMatchObject({ complete: true, passed: true });
});

test('nối dây: có đường nối giữa hai chấm của mỗi cặp', async ({ page }) => {
  await start(page, [KINDS.link.q]);
  await expect(quiz(page).locator('.lq-link__lines path')).toHaveCount(0);
  await place(page, '0', '0');
  await expect(quiz(page).locator('.lq-link__lines path')).toHaveCount(1);
  await place(page, '1', '1');
  await expect(quiz(page).locator('.lq-link__lines path')).toHaveCount(2);
});

test('chữ phản hồi lấy từ token theme: đổi theme thì chữ đổi', async ({ page }) => {
  await createCourse(page, 'Quiz theme', { theme: 'Biển đêm' });
  await addObjects(page, [quizCard([KINDS.one.q])]);
  await preview(page);
  await KINDS.one.wrong(page);
  await submit(page).click();
  await expect(feedback(page)).toHaveText(OCEAN.tokens.quiz.noText);
  await KINDS.one.right(page);
  await submit(page).click();
  await expect(feedback(page)).toHaveText(OCEAN.tokens.quiz.okText);
  expect(OCEAN.tokens.quiz.okText).not.toBe(DEFAULT.tokens.quiz.okText);
});

test('sự kiện correct / wrong / complete chạy trigger', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [quizCard([KINDS.one.q])]);
  await editCourse(
    page,
    `for (const sc of d.scenes) for (const sl of sc.slides) {
       if (sl.id !== s.slideId) continue;
       sl.vars = [{ name: 'ok', type: 'number', value: 0 }, { name: 'no', type: 'number', value: 0 }, { name: 'done', type: 'bool', value: false }];
       sl.triggers.push(
         { id: 't1', event: 'correct', source: 'qz', action: 'addVar', target: 'ok', value: 1, conds: [] },
         { id: 't2', event: 'wrong', source: 'qz', action: 'addVar', target: 'no', value: 1, conds: [] },
         { id: 't3', event: 'complete', source: 'qz', action: 'setVar', target: 'done', value: true, conds: [] },
       );
     }`,
  );
  await preview(page);
  await KINDS.one.wrong(page);
  await submit(page).click();
  expect(await vars(page)).toEqual({ ok: 0, no: 1, done: false });
  await KINDS.one.right(page);
  await submit(page).click();
  expect(await vars(page)).toEqual({ ok: 1, no: 1, done: true });
  const presses: string[] = await page.evaluate(() => (window as any).__scPlay.sound.presses);
  // Âm phản hồi theo theme (bản 6): sai = `buzz`, đúng = `chime`.
  expect(presses).toEqual(['sfx:buzz', 'sfx:chime']);
});

test('Panel Quiz Card có mục Câu, Chấm', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await library(page).locator('button.cl-item[data-preset="choice-abcd"]').click();
  const text = (await panel(page).innerText()).toLowerCase();
  await expect(panel(page).getByTestId('question-list')).toBeVisible();
  expect(text).toContain('chấm');
});

// ---------- Thư viện và Panel ----------

test('thư viện Quiz Card: 5 dạng; mỗi mẫu chèn được và hợp lệ', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await expect(library(page).getByRole('tablist', { name: 'Dạng' }).getByRole('tab')).toHaveText([
    'Chọn đáp án',
    'Ghép và kéo thả',
    'Điền, gõ, viết',
    'Đúng / Sai',
    'Gạch chân',
    'Mẫu của tôi (0)',
  ]);
  const counts: Record<string, number> = {
    // Mốc 10 đợt 8: mẫu chỉ khác cách hiện đã gom (đổi kiểu ở Panel).
    'Chọn đáp án': 2,
    'Ghép và kéo thả': 3,
    'Điền, gõ, viết': 1,
    'Đúng / Sai': 1,
    'Gạch chân': 1,
  };
  const all: string[] = [];
  for (const [tab, n] of Object.entries(counts)) {
    await library(page).getByRole('tab', { name: tab, exact: true }).click();
    await expect(library(page).locator('.cl-item')).toHaveCount(n);
    all.push(
      ...(await library(page)
        .locator('.cl-item')
        .evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.preset!))),
    );
  }
  await page.keyboard.press('Escape');
  await expect(library(page)).toHaveCount(0);
  for (const preset of all) {
    await tool(page, 'Quiz Card').click();
    const tab = library(page).getByRole('tab');
    for (let i = 0; i < 5; i++) {
      await tab.nth(i).click();
      if (await library(page).locator(`button.cl-item[data-preset="${preset}"]`).count()) break;
    }
    await library(page).locator(`button.cl-item[data-preset="${preset}"]`).click();
    await expect(canvas(page).locator(`.lq[data-preset="${preset}"]`)).toHaveCount(1);
    await page.keyboard.press('Delete');
    if (await page.getByRole('alertdialog').count()) await confirmIn(page, 'Xóa');
  }
  expect((await course(page)).formatVersion).toBe(13);
});

test('Panel Quiz Card: thêm câu, đổi kiểu câu, sửa đáp án, đổi mẫu không mất nội dung', async ({
  page,
}) => {
  await createCourse(page);
  await tool(page, 'Quiz Card').click();
  await library(page).locator('button.cl-item[data-preset="choice-abcd"]').click();
  const q = async () => (await objs(page)).find((o) => o.type === 'quizCard').quiz;
  // Câu và đáp án sửa ở Panel cấp Câu (SPEC §8.5.1).
  await panel(page).locator('[data-question="0"]').click();
  await panel(page).getByLabel('Câu hỏi', { exact: true }).fill('Con nào là mèo?');
  await panel(page).getByLabel('Câu hỏi', { exact: true }).blur();
  await expect(canvas(page).locator('.lq-prompt__text')).toHaveText('Con nào là mèo?');
  await panel(page).getByLabel('Chữ đáp án 2').fill('chó');
  await panel(page).getByLabel('Chữ đáp án 2').blur();
  await panel(page).getByLabel('Đáp án 2 đúng').check();
  let data = await q();
  expect(data.questions[0].options[1].text).toBe('chó');
  expect(data.questions[0].answer).toEqual([data.questions[0].options[1].id]);
  // Khi soạn: đáp án đúng có dấu cho người soạn.
  await expect(canvas(page).locator('.lq-opt[data-answer]')).toHaveText(/chó/);
  // Thêm câu thứ hai rồi đổi kiểu.
  await panel(page).getByTestId('sub-back').click();
  await panel(page).getByRole('button', { name: '+ Câu' }).click();
  await expect(canvas(page).locator('.lq-num')).toHaveText('Câu 2/2');
  await panel(page).locator('[data-question="1"]').click();
  await panel(page).getByLabel('Kiểu câu').selectOption('write');
  await expect(canvas(page).locator('.lq-write')).toHaveCount(1);
  data = await q();
  expect(data.questions).toHaveLength(2);
  expect(data.questions[1].kind).toBe('write');
  // Đổi mẫu trong cùng dạng: nội dung giữ nguyên.
  await panel(page).getByRole('button', { name: 'Câu trước' }).click();
  await panel(page).getByTestId('sub-back').click();
  // 0.7.11: "Dạng và mẫu" của Quiz Card gập sẵn; mở ra rồi chọn mẫu.
  await panel(page).locator('.ui-section__head', { hasText: 'Dạng và mẫu' }).click();
  await panel(page).locator('button.pc-preset[data-preset="choice-tiles"]').click();
  data = await q();
  expect(data.preset).toBe('choice-tiles');
  expect(data.questions[0].prompt).toBe('Con nào là mèo?');
  expect(data.questions[0].options[1].text).toBe('chó');
  await expect(canvas(page).locator('.lq-opts')).toHaveAttribute('data-view', 'tiles');
  // Xóa câu luôn hỏi.
  await panel(page).locator('[data-question="1"]').click();
  await panel(page).getByRole('button', { name: 'Xóa câu' }).click();
  await confirmIn(page, 'Xóa');
  expect((await q()).questions).toHaveLength(1);
  // Sửa câu hỏi tại chỗ.
  await canvas(page).locator('.lq-prompt__text').dblclick();
  await page.keyboard.type('Which one?');
  await panel(page).getByTestId('sub-title').click();
  expect((await q()).questions[0].prompt).toBe('Which one?');
});

// ---------- Quiz đối tượng ----------

test('5 loại Quiz đối tượng chèn được từ thanh công cụ', async ({ page }) => {
  await createCourse(page);
  for (const name of ['Chọn một', 'Chọn nhiều', 'Kéo thả', 'Nhập chữ', 'Vùng bấm'])
    await pickFromSplit(page, 'Quiz', name);
  expect((await objs(page)).map((o) => o.type)).toEqual([
    'pickOne',
    'pickMany',
    'dragDrop',
    'textEntry',
    'hotspotQuiz',
  ]);
  await expect(canvas(page).locator('.lq--obj')).toHaveCount(5);
});

const item = (id: string, type: string, y: number, config: Record<string, unknown>) => ({
  id,
  type,
  name: id,
  x: 200,
  y,
  w: 900,
  h: 220,
  config,
});

test('Chọn một và Chọn nhiều: chấm, lượt thử, sự kiện', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    item('p1', 'pickOne', 40, {
      options: ['🍎', '🍌', '🍇'],
      answer: [1],
      tries: 2,
      cols: 3,
      points: 1,
    }),
    item('p2', 'pickMany', 420, {
      options: ['a', 'b', 'c'],
      answer: [0, 2],
      tries: 2,
      cols: 3,
      points: 1,
    }),
  ]);
  await preview(page);
  // Chọn một: bấm là chấm ngay.
  await quiz(page, 'p1').locator('[data-opt="0"]').click();
  await expect(feedback(page, 'p1')).toHaveText(DEFAULT.tokens.quiz.noText);
  await quiz(page, 'p1').locator('[data-opt="1"]').click();
  await expect(feedback(page, 'p1')).toHaveText(DEFAULT.tokens.quiz.okText);
  expect(await run(page, 'p1')).toMatchObject({ complete: true, passed: true });
  // Số cột theo cấu hình.
  const cols = await quiz(page, 'p1')
    .locator('.lq-opts')
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length);
  expect(cols).toBe(3);
  // Chọn nhiều: chọn rồi Submit.
  await quiz(page, 'p2').locator('[data-opt="0"]').click();
  await quiz(page, 'p2').locator('[data-opt="2"]').click();
  await submit(page, 'p2').click();
  expect(await run(page, 'p2')).toMatchObject({ complete: true, passed: true });
});

test('Kéo thả và Nhập chữ', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    item('dd', 'dragDrop', 40, {
      pairs: [
        { item: '🍎', target: 'apple' },
        { item: '🍌', target: 'banana' },
      ],
      points: 1,
    }),
    item('te', 'textEntry', 520, {
      prompt: '🍎 = ?',
      answers: ['apple'],
      caseSensitive: false,
      tries: 3,
      points: 1,
    }),
  ]);
  await preview(page);
  await quiz(page, 'dd').locator('[data-src="0"]').click();
  await quiz(page, 'dd').locator('[data-drop="0"]').click();
  await quiz(page, 'dd').locator('[data-src="1"]').click();
  await quiz(page, 'dd').locator('[data-drop="1"]').click();
  expect(await run(page, 'dd')).toMatchObject({ complete: true, passed: true });
  await expect(quiz(page, 'te')).toContainText('🍎 = ?');
  await quiz(page, 'te').getByLabel('Câu trả lời').fill('pear');
  await page.keyboard.press('Enter');
  await expect(feedback(page, 'te')).toHaveText(DEFAULT.tokens.quiz.noText);
  await quiz(page, 'te').getByLabel('Câu trả lời').fill('APPLE');
  await page.keyboard.press('Enter');
  expect(await run(page, 'te')).toMatchObject({ complete: true, passed: true });
});

test('Quiz vùng bấm: vùng đáp án là các Hotspot; bấm sai rồi bấm đúng', async ({ page }) => {
  await createCourse(page);
  await addObjects(page, [
    {
      id: 'h1',
      type: 'hotspot',
      name: 'Vùng 1',
      x: 100,
      y: 500,
      w: 300,
      h: 300,
      config: { shape: 'rect' },
    },
    {
      id: 'h2',
      type: 'hotspot',
      name: 'Vùng 2',
      x: 700,
      y: 500,
      w: 300,
      h: 300,
      config: { shape: 'rect' },
    },
    item('hq', 'hotspotQuiz', 40, {
      zones: ['h1', 'h2'],
      correct: ['h2'],
      tries: 2,
      points: 1,
      prompt: 'Bấm vào vùng đúng',
    }),
  ]);
  // Panel: chọn vùng và vùng đúng từ danh sách Hotspot của slide.
  await canvas(page).locator('[data-oid="hq"]').click();
  await expect(panel(page).getByLabel('Vùng 1 là vùng đáp án')).toBeChecked();
  await expect(panel(page).getByLabel('Vùng 2 là vùng đúng')).toBeChecked();
  await expect(panel(page).getByLabel('Vùng 1 là vùng đúng')).not.toBeChecked();
  await preview(page);
  await expect(quiz(page, 'hq')).toContainText('Bấm vào vùng đúng');
  await frame(page).locator('[data-oid="h1"]').click();
  await expect(feedback(page, 'hq')).toHaveText(DEFAULT.tokens.quiz.noText);
  await frame(page).locator('[data-oid="h2"]').click();
  await expect(feedback(page, 'hq')).toHaveText(DEFAULT.tokens.quiz.okText);
  expect(await run(page, 'hq')).toMatchObject({ complete: true, passed: true });
});

test('mẫu "Nhiều câu cùng lúc": hiện mọi câu, một nút Submit chấm tất cả', async ({ page }) => {
  await start(page, [KINDS.one.q, { ...KINDS.one.q, answer: ['b'] }], { preset: 'choice-all' });
  await expect(quiz(page).locator('.lq-q')).toHaveCount(2);
  await quiz(page).locator('[data-q="q1"] [data-opt="a"]').click();
  await quiz(page).locator('[data-q="q2"] [data-opt="a"]').click();
  await submit(page).click();
  expect((await run(page)).qs.q1).toMatchObject({ done: true, ok: true });
  expect((await run(page)).qs.q2).toMatchObject({ done: false, tries: 1 });
  await expect(feedback(page)).toContainText(DEFAULT.tokens.quiz.noText);
  await quiz(page).locator('[data-q="q2"] [data-opt="b"]').click();
  await submit(page).click();
  await expect(quiz(page).getByTestId('quiz-result')).toContainText('Điểm 2/2 · Đạt');
});

// Mốc 10 · đợt 14–16 · Chuẩn hóa chữ (SPEC §7.5, docs/KE-HOACH-CHUAN-HOA-CHU.md).
import { expect, test, type Locator, type Page } from './fixtures';
import {
  addObjects,
  canvas,
  course,
  courseMenu,
  createCourse,
  editCourse,
  objByName,
  objEl,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

const px = async (el: Locator) => el.evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
const near = async (el: Locator, want: number) => expect(await px(el)).toBeCloseTo(want, 0);
const typeBase = async (page: Page) => (await course(page)).theme.tokens.type?.base ?? null;
/** Bỏ nhóm `type` khỏi theme: giả course cũ (trước bản 2.6). */
const makeOld = (page: Page) => editCourse(page, 'delete d.theme.tokens.type;');

const TEXTS = [
  {
    type: 'text',
    name: 'T1',
    text: 'Tiêu đề',
    x: 100,
    y: 60,
    w: 1200,
    h: 120,
    style: { role: 'h1' },
  },
  {
    type: 'text',
    name: 'Lệnh',
    text: 'Đọc và chọn',
    x: 100,
    y: 220,
    w: 1200,
    h: 80,
    style: { role: 'cmd' },
  },
  { type: 'text', name: 'Cũ', text: 'Chưa gán', x: 100, y: 340, w: 1200, h: 100 },
  { type: 'button', name: 'Nút', text: 'Start', x: 100, y: 500, w: 360, h: 110 },
];

function quizCard() {
  return {
    id: 'qz',
    type: 'quizCard',
    name: 'Quiz',
    x: 700,
    y: 400,
    w: 1100,
    h: 640,
    quiz: {
      form: 'choice',
      preset: 'choice-abcd',
      layout: 'column',
      scale: 1.5,
      parts: { chip: true, num: true, q: true, opts: true, check: true },
      text: { chip: 'Quiz' },
      questions: [
        {
          id: 'q1',
          prompt: 'Câu hỏi',
          points: 1,
          kind: 'one',
          options: [
            { id: 'a', text: 'cat', img: null, emoji: null },
            { id: 'b', text: 'dog', img: null, emoji: null },
          ],
          answer: ['a'],
        },
      ],
      tries: 2,
      exam: false,
      passPct: 80,
      shuffle: false,
      feedback: { mode: 'bar', sound: false, confetti: false },
      look: {},
    },
  };
}
/** Đợt 17: trang nhiều chữ tự đo mật độ; các kiểm của đợt 14–16 so theo bảng ở mật độ Vừa nên chọn tay Vừa. */
const normalDensity = (page: Page) =>
  editCourse(
    page,
    "for (const sc of d.scenes) for (const sl of sc.slides) for (const l of sl.layers) if (l.id === s.layerId) l.density = 'normal';",
  );
const quizRoot = (page: Page) => canvas(page).locator('[data-oid="qz"] .lq').first();

test('đợt 14: course mới có cỡ gốc 32; đổi cỡ gốc ở Menu course, hoàn tác về như cũ', async ({
  page,
}) => {
  await createCourse(page);
  await normalDensity(page);
  expect(await typeBase(page)).toBe(32);
  await addObjects(page, TEXTS);
  await near(await objEl(page, 'T1'), 60);
  await courseMenu(page, /Cỡ gốc 48/);
  expect(await typeBase(page)).toBe(48);
  await near(await objEl(page, 'T1'), 90);
  await page.keyboard.press('Control+z');
  expect(await typeBase(page)).toBe(32);
  await near(await objEl(page, 'T1'), 60);
});

test('đợt 14: course cũ (theme chưa có type) vẽ như cũ; chọn cỡ gốc thì dùng thang mới', async ({
  page,
}) => {
  await createCourse(page);
  await normalDensity(page);
  await addObjects(page, [...TEXTS, quizCard()]);
  await makeOld(page);
  expect(await typeBase(page)).toBeNull();
  // Thang cũ: vai trò bị bỏ qua, bậc M = 50; card 16 × 1,5 = 24.
  await near(await objEl(page, 'T1'), 50);
  await near(quizRoot(page), 24);
  await page.getByRole('button', { name: 'Menu course' }).click();
  await expect(page.getByRole('menuitem', { name: /Course đang dùng cỡ chữ cũ/ })).toBeDisabled();
  await page.keyboard.press('Escape');
  await courseMenu(page, /Cỡ gốc 40/);
  expect(await typeBase(page)).toBe(40);
  await near(await objEl(page, 'T1'), 75);
  await near(quizRoot(page), 40);
});

test('đợt 15: Text theo vai trò; Lệnh nghiêng màu phụ; Text chưa gán giữ bậc cũ; Nút theo khối', async ({
  page,
}) => {
  await createCourse(page);
  await normalDensity(page);
  await addObjects(page, TEXTS);
  const t1 = await objEl(page, 'T1');
  await expect(t1).toHaveCSS('font-weight', '700');
  await expect(t1).toHaveCSS('line-height', `${60 * 1.22}px`);
  const cmd = await objEl(page, 'Lệnh');
  await near(cmd, 29);
  await expect(cmd).toHaveCSS('font-style', 'italic');
  const muted = (await course(page)).theme.tokens.color.muted as string;
  const rgb = `rgb(${[1, 3, 5].map((i) => parseInt(muted.slice(i, i + 2), 16)).join(', ')})`;
  await expect(cmd).toHaveCSS('color', rgb);
  await near(await objEl(page, 'Cũ'), 50);
  // Nút 360 × 110, "Start": bậc lớn nhất ≤ 0,45 × 110 = 48.
  await near(await objEl(page, 'Nút'), 48);
  // Đổi vai trò ở Panel.
  await t1.click();
  await page.getByTestId('text-role').selectOption('h2');
  await near(await objEl(page, 'T1'), 48);
  expect((await objByName(page, 'T1')).style.role).toBe('h2');
});

test('đợt 16: Quiz Card theo vai trò: thân 32, câu hỏi Tiêu đề 2, Submit Nhãn, chip Nhãn', async ({
  page,
}) => {
  await createCourse(page);
  await normalDensity(page);
  await addObjects(page, [quizCard()]);
  await near(quizRoot(page), 32);
  const q = canvas(page).locator('[data-oid="qz"]');
  await near(q.locator('.lq-prompt__text').first(), 48);
  await near(q.getByTestId('quiz-submit'), 26.56);
  await near(q.locator('.lc-chip').first(), 26.56);
  // Không chữ nào dưới sàn 24.
  const all = await q
    .locator('*')
    .evaluateAll((els) =>
      els
        .filter((e) => (e as HTMLElement).innerText?.trim() && !e.children.length)
        .map((e) => parseFloat(getComputedStyle(e).fontSize)),
    );
  expect(Math.min(...all)).toBeGreaterThanOrEqual(24);
});

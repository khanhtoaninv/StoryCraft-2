// Mốc 9 đợt 1 (DE-XUAT-KE-HOACH-MOC-9.md mục 2): đo số bước của 10 thao tác dựng bài hay dùng nhất
// và bài mẫu chuẩn, theo cách nhanh nhất hiện có (Tự quyết T3). Mỗi thao tác đo 3 lần, mỗi lần trên
// một trình duyệt sạch; 3 lần phải ra cùng số. Số đo ghi vào test-results/do-buoc.jsonl để chép vào
// docs/DO-BUOC-MOC-9.md. Đợt 3: số bước không được vượt giới hạn trong e2e/so-buoc-toi-da.json.
import { readFileSync } from 'node:fs';
import type { Browser } from '@playwright/test';
import { expect, test, type Page } from './fixtures';
import {
  addObjects,
  clickEmpty,
  clickObject,
  createCourse,
  objs,
  openSample,
  pickFromSplit,
  selectInTree,
  slide,
  tool,
} from './helpers';
import {
  chooseFile,
  installStepCounter,
  logSteps,
  readSteps,
  resetSteps,
  type Steps,
} from './buoc';

/* eslint-disable @typescript-eslint/no-explicit-any -- dữ liệu course đọc từ cửa kiểm không có kiểu */

/** Đợt 3: giới hạn bước tối đa mỗi thao tác (hồi quy: bước không được tăng lại). */
const MAX_STEPS = JSON.parse(readFileSync('e2e/so-buoc-toi-da.json', 'utf8')) as Record<
  string,
  number
>;

const VIEWPORT = { width: 1600, height: 900 };
test.use({ viewport: VIEWPORT });

const panel = (page: Page) => page.getByTestId('panel');
const qm = (page: Page) => page.getByTestId('quick-menu');
const mp3 = (name: string) => ({ name, mimeType: 'audio/mpeg', buffer: Buffer.from('ID3-giả') });
const lessonOf = async (page: Page) =>
  (await slide(page)).layers.find((l: any) => l.kind === 'lesson');
const tasksOf = async (page: Page) =>
  (await slide(page)).layers.filter((l: any) => l.kind === 'task');
const box = (name: string, x: number, y: number) => ({ name, x, y, w: 200, h: 150 });

interface StepOp {
  id: string;
  name: string;
  /** Dựng trạng thái đầu (không đếm). */
  setup: (page: Page) => Promise<void>;
  /** Thao tác cần đo (đếm từ đầu tới cuối). */
  act: (page: Page) => Promise<void>;
  /** Kiểm kết quả đúng (không đếm). */
  check: (page: Page) => Promise<void>;
}

const OPS: StepOp[] = [
  {
    id: 'slide-bai-hoc',
    name: '1. Thêm slide mới có sẵn Layer Bài học (thay "tạo slide từ mẫu", Q2)',
    setup: (page) => createCourse(page),
    act: async (page) => {
      const scene = page.getByTestId('scene').first();
      await scene.locator('.sb-row--scene').hover();
      await scene.getByRole('button', { name: 'Thêm slide vào scene' }).click();
      await pickFromSplit(page, 'Layer mới', 'Bài học');
    },
    check: async (page) => {
      const c = await page.evaluate(() => (window as any).__sc.store.getState().course);
      expect(c.scenes[0].slides).toHaveLength(2);
      expect(await lessonOf(page)).toBeTruthy();
    },
  },
  {
    id: 'them-task',
    name: '2. Thêm Task (từ mẫu)',
    setup: async (page) => {
      await createCourse(page);
      await pickFromSplit(page, 'Layer mới', 'Bài học');
    },
    act: async (page) => {
      await panel(page).getByTestId('panel-add-task').click();
      await page.getByRole('menuitem', { name: 'Reading', exact: true }).click();
    },
    check: async (page) => expect(await tasksOf(page)).toHaveLength(1),
  },
  {
    id: 'text-am',
    name: '3. Thêm Text có âm đọc',
    setup: (page) => createCourse(page),
    act: async (page) => {
      await tool(page, 'Text').click();
      const o = (await objs(page)).at(-1);
      await clickObject(page, o.name, { double: true });
      await page.keyboard.type('Xin chào');
      await page.keyboard.press('Escape');
      await chooseFile(page, qm(page).locator('[data-qid="readAudio"]'), mp3('doc.mp3'));
    },
    check: async (page) => {
      const o = (await objs(page)).at(-1);
      expect(o.type).toBe('text');
      expect(JSON.stringify(o.text)).toContain('Xin chào');
      // Gắn âm chạy không đồng bộ: chờ thay vì đọc một lần.
      await expect.poll(async () => (await objs(page)).at(-1).audios?.length).toBe(1);
    },
  },
  {
    id: 'hinh-am',
    name: '4. Thêm Hình có âm',
    setup: (page) => createCourse(page),
    act: async (page) => {
      await tool(page, 'Hình').click();
      await chooseFile(page, qm(page).locator('[data-qid="imageAudio"]'), mp3('hinh.mp3'));
    },
    check: async (page) => {
      const o = (await objs(page)).at(-1);
      expect(o.type).toBe('image');
      await expect.poll(async () => (await objs(page)).at(-1).audios?.length).toBe(1);
    },
  },
  {
    id: 'quiz-card',
    name: '5. Tạo Quiz Card',
    setup: (page) => createCourse(page),
    act: async (page) => {
      await tool(page, 'Quiz Card').click();
      await page
        .getByTestId('template-library')
        .locator('button.cl-item[data-preset="choice-abcd"]')
        .click();
    },
    check: async (page) => expect((await objs(page)).map((o) => o.type)).toContain('quizCard'),
  },
  {
    id: 'freequiz-chon',
    name: '6. Tạo FreeQuiz từ đối tượng đang chọn (3 đối tượng)',
    setup: async (page) => {
      await createCourse(page);
      await addObjects(page, [box('A', 200, 200), box('B', 500, 200), box('C', 800, 200)]);
    },
    act: async (page) => {
      for (const [i, n] of ['A', 'B', 'C'].entries()) await selectInTree(page, n, i > 0);
      await qm(page)
        .getByRole('button', { name: /FreeQuiz/ })
        .first()
        .click();
    },
    check: async (page) => expect((await objs(page)).some((o) => o.type === 'freequiz')).toBe(true),
  },
  {
    id: 'gan-am',
    name: '7. Gắn audio cho đối tượng có sẵn',
    setup: async (page) => {
      await createCourse(page);
      await tool(page, 'Hình').click(); // dựng sẵn một Hình, rồi bỏ chọn
      await clickEmpty(page);
    },
    act: async (page) => {
      await clickObject(page, 'Hình');
      await chooseFile(page, qm(page).locator('[data-qid="imageAudio"]'), mp3('am.mp3'));
    },
    check: async (page) =>
      expect
        .poll(async () => (await objs(page)).find((o) => o.name === 'Hình').audios?.length)
        .toBe(1),
  },
  {
    id: 'bo-cuc-block',
    name: '8. Đổi bố cục Block (Block gốc của Task: 1 màn → 2 màn)',
    setup: (page) => openSample(page),
    act: async (page) => {
      await page.locator('[data-layer-row="tk4"]').click();
      await qm(page).getByRole('button', { name: 'Bố cục Block gốc' }).click();
      await page
        .getByRole('button', { name: /^2 màn/ })
        .first()
        .click();
      const dlg = page.getByRole('alertdialog');
      await dlg.waitFor({ timeout: 1000 }).catch(() => undefined);
      if (await dlg.count())
        await dlg.getByRole('button', { name: 'Đổi bố cục', exact: true }).click();
    },
    check: async (page) => expect(qm(page).getByRole('button', { name: 'Đổi bên' })).toBeEnabled(),
  },
  {
    id: 'nhan-doi-task',
    name: '9. Nhân đôi Task',
    setup: (page) => openSample(page),
    act: async (page) => {
      await page.locator('[data-layer-row="tk2"]').click();
      await qm(page).getByRole('button', { name: 'Nhân đôi Task' }).click();
    },
    check: async (page) => expect(await tasksOf(page)).toHaveLength(5),
  },
  {
    id: 'trigger-mo-layer',
    name: '10. Đặt trigger mở layer (bấm đối tượng thì hiện layer)',
    setup: async (page) => {
      await createCourse(page);
      await addObjects(page, [{ ...box('Nút', 300, 300), type: 'button' }]);
    },
    act: async (page) => {
      await clickObject(page, 'Nút');
      await panel(page).getByTestId('create-layer').click();
    },
    check: async (page) => {
      const s = await slide(page);
      expect(s.triggers).toEqual(
        expect.arrayContaining([expect.objectContaining({ event: 'click', action: 'showLayer' })]),
      );
    },
  },
  {
    id: 'mau-task',
    name: 'Mốc 10 đợt 7: thêm Task từ dạng phổ thông (chọn dạng, hộp điền, Xong)',
    setup: async (page) => {
      await createCourse(page);
      await pickFromSplit(page, 'Layer mới', 'Bài học');
    },
    act: async (page) => {
      await panel(page).getByTestId('panel-add-task').click();
      await page.getByRole('menuitem', { name: '1. Trắc nghiệm một đáp án', exact: true }).click();
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'Xong', exact: true })
        .click();
    },
    check: async (page) => {
      const [t] = await tasksOf(page);
      expect(t.task.blocks.length).toBeGreaterThan(0);
    },
  },
  {
    id: 'goi-y-mau',
    name: 'Mốc 10 đợt 8: dán nội dung → chọn dạng gợi ý → Xong (Tạo Task từ nội dung)',
    setup: async (page) => {
      await createCourse(page);
      await pickFromSplit(page, 'Layer mới', 'Bài học');
    },
    act: async (page) => {
      await panel(page).getByTestId('task-from-content').click();
      await page
        .getByTestId('content-input')
        .fill('Which animal can fly?\nA. fish\nB. bird*\nC. cat\nD. dog');
      await page.getByTestId('content-pick').first().click();
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'Xong', exact: true })
        .click();
    },
    check: async (page) => {
      const [t] = await tasksOf(page);
      expect(t.objects.some((o: any) => o.type === 'quizCard')).toBe(true);
    },
  },
  {
    id: 'ctrlk-mau',
    name: 'Mốc 10 đợt 12: chèn mẫu bằng Ctrl K (Ctrl K → gõ tên → Enter → Chèn)',
    setup: async (page) => {
      await createCourse(page);
      await pickFromSplit(page, 'Layer mới', 'Bài học');
    },
    act: async (page) => {
      await page.keyboard.press('Control+k');
      await page.getByTestId('cmdk-input').fill('Reading');
      await page.keyboard.press('Enter');
      await page
        .getByRole('alertdialog')
        .getByRole('button', { name: 'Chèn', exact: true })
        .click();
    },
    check: async (page) => {
      await expect.poll(async () => (await tasksOf(page)).length).toBe(6);
    },
  },
  {
    id: 'bai-mau',
    name: 'Bài mẫu chuẩn: 1 slide, 1 bài học, 3 Task, 1 FreeQuiz (chưa tính gõ nội dung)',
    setup: (page) => createCourse(page),
    act: async (page) => {
      await pickFromSplit(page, 'Layer mới', 'Bài học');
      for (let i = 0; i < 3; i++) {
        await page.getByTestId('add-task').click();
        await page.getByRole('menuitem', { name: 'Tự do', exact: true }).click();
      }
      await pickFromSplit(page, 'Quiz', 'FreeQuiz');
    },
    check: async (page) => {
      expect(await lessonOf(page)).toBeTruthy();
      expect(await tasksOf(page)).toHaveLength(3);
      expect((await objs(page)).some((o) => o.type === 'freequiz')).toBe(true);
    },
  },
];

/** Đo một thao tác một lần trên trình duyệt sạch. */
async function measureOnce(browser: Browser, op: StepOp): Promise<Steps> {
  const ctx = await browser.newContext({ viewport: VIEWPORT });
  try {
    const page = await ctx.newPage();
    await installStepCounter(page);
    await op.setup(page);
    await resetSteps(page);
    await op.act(page);
    const s = await readSteps(page);
    await op.check(page);
    return s;
  } finally {
    await ctx.close();
  }
}

for (const op of OPS)
  test(`đo bước: ${op.name}`, async ({ browser }) => {
    const runs: Steps[] = [];
    for (let i = 0; i < 3; i++) runs.push(await measureOnce(browser, op));
    logSteps(op.id, runs);
    // Chạy 3 lần ra cùng số (thước đo đợt 1).
    expect(runs[1], `${op.id}: lần 2 khác lần 1`).toEqual(runs[0]);
    expect(runs[2], `${op.id}: lần 3 khác lần 1`).toEqual(runs[0]);
    expect(runs[0].steps).toBeGreaterThan(0);
    // Đợt 3: không vượt giới hạn bước (e2e/so-buoc-toi-da.json).
    expect(MAX_STEPS[op.id], `${op.id}: thiếu giới hạn bước`).toBeGreaterThan(0);
    expect(runs[0].steps, `${op.id}: số bước vượt giới hạn`).toBeLessThanOrEqual(MAX_STEPS[op.id]);
  });

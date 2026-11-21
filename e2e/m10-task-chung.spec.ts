// Mốc 10 đợt 8–10 (0.10.13; kế hoạch mốc 10 mục 4, 8, 10 đợt 8–10): ô "Tạo Task từ nội dung" (gợi ý dạng, kết quả
// qua hộp Điền, dán → chèn ≤ 3 bước); Task chung (3 chế độ, giữ khi đổi Task, A− / A+, nhảy đoạn), ký hiệu số /
// icon (số không lệch khi chèn icon); liên kết Task ↔ Task chung (vai trò, gán bằng chứng, Xem bằng chứng tô
// đúng chỗ, Tô từ khóa, Nghe từng câu); Panel → màn thao tác viền sáng đối tượng (SPEC §12.2).
import { expect, test, type Page } from './fixtures';
import { installStepCounter, readSteps, resetSteps } from './buoc';
import { confirmIn, dialog, editCourse, openSample } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const layers = (page: Page): Promise<any[]> =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    const sl = s.course.scenes.flatMap((x: any) => x.slides).find((x: any) => x.id === s.slideId);
    return sl.layers;
  });
const layerOf = async (page: Page, id: string) => (await layers(page)).find((l) => l.id === id);
const rtCall = (page: Page, src: string) =>
  page.evaluate((code) => new Function('rt', `return (${code})`)((window as any).__scPlay.rt), src);

const PANDA =
  'A Giant pandas live in the mountains of central China. The forests there are cool and wet.\nB Pandas eat bamboo for about twelve hours a day. An adult panda can eat 12 kilograms of it.\nC A baby panda is very small. At birth, it is pink and has no fur.';

/**
 * Course mẫu, slide 1: thêm Task chung "Bài đọc" (`sh`, ghim cạnh, vai trò reading, Text `o_sht` có đoạn A–C, từ
 * khóa bamboo) đứng đầu bài học; tk3 (Quiz Card có câu t3q1) trỏ vai trò reading, bằng chứng câu 2 và cả đoạn.
 */
async function withShared(page: Page, mode = 'pin') {
  await openSample(page);
  await editCourse(
    page,
    `const sl = d.scenes[0].slides[0];
     const les = sl.layers.find((l) => l.id === 'ly_lesson');
     const tk1 = sl.layers.find((l) => l.id === 'tk1');
     const root = { ...tk1.objects[0], id: 'o_shr', layout: { ...tk1.objects[0].layout, dir: 'column' } };
     const sh = {
       id: 'sh', name: 'Bài đọc', base: false, kind: 'task', parent: les.id, media: { onRevisit: 'reset' },
       objects: [root, { id: 'o_sht', type: 'text', name: 'Bài đọc', x: 0, y: 0, w: 600, h: 400, parent: 'o_shr', order: 1,
         sizing: { w: 'fill', h: 'hug' }, text: ${JSON.stringify(PANDA)} }],
       task: { shared: { mode: '${mode}', role: 'reading' }, links: [{ q: '@keywords', target: ['bamboo'] }] },
     };
     sl.layers.splice(sl.layers.indexOf(tk1), 0, sh);
     const tk3 = sl.layers.find((l) => l.id === 'tk3');
     tk3.task.links = [{ q: '@role', target: ['reading'] }, { q: 'o_t3q:t3q1', target: ['o_sht#2', 'o_sht'] }];`,
  );
}
async function teachLesson(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
  await frame(page).locator('[data-oid="o_start"]').click();
  await expect(frame(page).getByTestId('lesson-shell')).toBeVisible();
}
const num = (page: Page, task: string) =>
  frame(page).locator(`[data-testid="lesson-num"][data-task="${task}"]`);

// ---------- Đợt 8: ô "Tạo Task từ nội dung" ----------

test('dán nội dung → gợi ý 1–3 dạng kèm ảnh thu nhỏ, thẻ; chọn → hộp Điền đã điền, thẻ là ô tích; Xong → Task', async ({
  page,
}) => {
  await openSample(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  const n0 = (await layers(page)).filter((l) => l.kind === 'task').length;
  await panel(page).getByTestId('task-from-content').click();
  const box = page.getByTestId('content-task');
  await box
    .getByTestId('content-input')
    .fill(
      'Choose the correct answer.\n1. What colour is the sky?\nA. blue*\nB. green\nC. red\n\n2. Which animal can fly?\nA. fish\nB. bird*\nC. cat',
    );
  const picks = box.getByTestId('content-pick');
  await expect(picks.first()).toHaveAttribute('data-form', 'choice-one');
  expect(await picks.count()).toBeLessThanOrEqual(3);
  await expect(picks.first().locator('.tpl-thumb')).toBeVisible();
  await expect(picks.first().locator('.tl-tag')).toContainText(['Trắc nghiệm']);
  await picks.first().click();
  const dlg = dialog(page);
  await expect(dlg.getByRole('heading')).toHaveText('Điền nội dung: Trắc nghiệm một đáp án');
  await expect(dlg.getByRole('textbox', { name: 'Đề', exact: true })).toHaveValue(
    'Choose the correct answer.',
  );
  await expect(dlg.getByRole('textbox', { name: 'Các câu hỏi' })).toHaveValue(/\*blue/);
  const tags = dlg.getByRole('group', { name: 'Thẻ gợi ý' }).getByRole('checkbox');
  expect(await tags.count()).toBeGreaterThan(1);
  await confirmIn(page, 'Xong');
  await expect
    .poll(async () => (await layers(page)).filter((l) => l.kind === 'task').length)
    .toBe(n0 + 1);
  const t = (await layers(page)).filter((l) => l.kind === 'task').at(-1);
  const quiz = t.objects.find((o: any) => o.type === 'quizCard').quiz;
  expect(quiz.questions).toHaveLength(2);
  expect(quiz.questions[1].answer).toEqual([quiz.questions[1].options[1].id]);
  // Một bước hoàn tác.
  await page.keyboard.press('Control+z');
  await expect
    .poll(async () => (await layers(page)).filter((l) => l.kind === 'task').length)
    .toBe(n0);
});

test('dán → chèn không quá 3 bước (goi-y-mau)', async ({ page }) => {
  await installStepCounter(page);
  await openSample(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  await resetSteps(page);
  await panel(page).getByTestId('task-from-content').click();
  await page
    .getByTestId('content-input')
    .fill('Match.\napple - quả táo\nbook - quyển sách\nchair - cái ghế');
  await page.getByTestId('content-pick').first().click();
  await confirmIn(page, 'Xong');
  const s = await readSteps(page);
  expect(s.steps).toBeLessThanOrEqual(3);
  const t = (await layers(page)).filter((l) => l.kind === 'task').at(-1);
  expect(t.objects.find((o: any) => o.type === 'quizCard').quiz.questions[0].pairs).toHaveLength(3);
});

test('không nhận ra dạng: báo, không chèn gì', async ({ page }) => {
  await openSample(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('ly_lesson'));
  await panel(page).getByTestId('task-from-content').click();
  await page.getByTestId('content-input').fill('xin chào');
  await expect(page.getByTestId('content-none')).toBeVisible();
  await expect(page.getByTestId('content-pick')).toHaveCount(0);
});

// ---------- Đợt 9: ký hiệu, Task chung ----------

test('ký hiệu: Task icon có nhãn, số chỉ đếm Task mang số; Task chung là icon sách', async ({
  page,
}) => {
  await withShared(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk1'));
  await panel(page).getByRole('radio', { name: 'Icon' }).click();
  await panel(page).locator('[data-testid="mark-icon"][data-icon="warmup"]').click();
  expect((await layerOf(page, 'tk1')).task.mark).toEqual({ kind: 'icon', icon: 'warmup' });
  await teachLesson(page);
  await expect(num(page, 'sh')).toHaveAttribute('data-mark', 'book');
  await expect(num(page, 'tk1')).toHaveAttribute('data-mark', 'flame');
  await expect(num(page, 'tk1')).toHaveAttribute('title', /Warm up/);
  await expect(num(page, 'tk2')).toHaveText('1');
  await expect(num(page, 'tk3')).toHaveText('2');
  await expect(num(page, 'tk4')).toHaveText('3');
});

test('Panel: bật Task chung, chọn chế độ / vai trò; tối đa 4 Task chung mỗi bài học', async ({
  page,
}) => {
  await openSample(page);
  for (const id of ['tk1', 'tk2', 'tk3', 'tk4']) {
    await page.evaluate((x) => (window as any).__sc.store.gotoLayer(x), id);
    await panel(page).getByRole('switch', { name: 'Là Task chung' }).click();
  }
  const shared = (await layers(page)).filter((l) => l.task?.shared);
  expect(shared).toHaveLength(4);
  expect(new Set(shared.map((l) => l.task.shared.role)).size).toBe(4);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk1'));
  await panel(page).getByRole('radio', { name: 'Thay khung' }).click();
  expect((await layerOf(page, 'tk1')).task.shared.mode).toBe('replace');
  // Task thứ 5 không bật được.
  await editCourse(
    page,
    `const sl = d.scenes[0].slides[0]; const t = JSON.parse(JSON.stringify(sl.layers.find((l) => l.id === 'tk4')));
     t.id = 'tk5'; delete t.task.shared; t.objects.forEach((o) => (o.id = o.id + '_5')); for (const o of t.objects) if (o.parent) o.parent = o.parent + '_5';
     sl.layers.push(t);`,
  );
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk5'));
  await panel(page).getByRole('switch', { name: 'Là Task chung' }).click();
  expect((await layerOf(page, 'tk5')).task.shared).toBeUndefined();
});

test('mở Task chung khi dạy = 1 chạm; Ghim cạnh giữ khi đổi Task, Task co sang nửa phải', async ({
  page,
}) => {
  await withShared(page, 'pin');
  await teachLesson(page);
  await expect(num(page, 'tk1')).toHaveAttribute('aria-current', 'true');
  // Một chạm: chỉ bấm nút của Task chung ở menu phải.
  await num(page, 'sh').click();
  const view = frame(page).getByTestId('shared-view');
  await expect(view).toHaveAttribute('data-mode', 'pin');
  await expect(num(page, 'sh')).toHaveAttribute('aria-pressed', 'true');
  // Task đang hiện vẫn là tk1, Block gốc co lại.
  const w = await frame(page)
    .locator('[data-oid="o_t1"]')
    .evaluate((el) => el.getBoundingClientRect().width);
  await num(page, 'tk2').click();
  await expect(view).toBeVisible();
  const w2 = await frame(page)
    .locator('[data-layer="tk2"] [data-oid="o_t2"]')
    .evaluate((el) => el.getBoundingClientRect().width);
  expect(w2).toBeLessThan(w * 1.01);
  expect(await rtCall(page, 'rt.curTask().id')).toBe('tk2');
  // Bấm lại nút Task chung: đóng.
  await num(page, 'sh').click();
  await expect(view).toHaveCount(0);
});

test('Khung nổi đóng khi đổi Task; Thay khung giữ bài làm của Task; đổi nhanh chế độ trên thanh Task chung', async ({
  page,
}) => {
  await withShared(page, 'float');
  await teachLesson(page);
  await num(page, 'sh').click();
  const view = frame(page).getByTestId('shared-view');
  await expect(view).toHaveAttribute('data-mode', 'float');
  await num(page, 'tk2').click();
  await expect(view).toHaveCount(0);
  await num(page, 'sh').click();
  await view.locator('[data-testid="shared-mode"][data-mode="replace"]').click();
  await expect(view).toHaveAttribute('data-mode', 'replace');
  expect(await rtCall(page, 'rt.curTask().id')).toBe('tk2');
  // ✕ của bài học đóng Task chung trước (như khung nổi).
  await frame(page).getByTestId('lesson-close').click();
  await expect(view).toHaveCount(0);
  await expect(frame(page).getByTestId('lesson-shell')).toBeVisible();
});

test('A− / A+ đổi cỡ chữ Task chung, giữ khi đổi Task; nhảy đoạn A, B, C', async ({ page }) => {
  await withShared(page, 'pin');
  await teachLesson(page);
  await num(page, 'sh').click();
  const view = frame(page).getByTestId('shared-view');
  await view.getByTestId('shared-zoom-in').click();
  await view.getByTestId('shared-zoom-in').click();
  await expect(view).toHaveAttribute('data-zoom', '1.2');
  await num(page, 'tk2').click();
  await expect(view).toHaveAttribute('data-zoom', '1.2');
  await expect(view.getByTestId('shared-jump')).toHaveText(['A', 'B', 'C']);
  await view.locator('[data-testid="shared-jump"][data-para="B"]').click();
  expect(await page.evaluate(() => (CSS as any).highlights?.get('lt-evidence')?.size ?? -1)).toBe(
    1,
  );
});

// ---------- Đợt 10: liên kết ----------

test('Xem bằng chứng: mở Task chung theo vai trò, tô câu và khung cả đoạn; Hiện đáp án cũng tô', async ({
  page,
}) => {
  await withShared(page, 'float');
  await teachLesson(page);
  await num(page, 'tk3').click();
  const cmd = frame(page).locator('[data-testid="task-cmd"][data-cmd="evidence"]');
  await cmd.click();
  const view = frame(page).getByTestId('shared-view');
  await expect(view).toHaveAttribute('data-shared', 'sh');
  await expect(view.locator('[data-oid="o_sht"]')).toHaveAttribute('data-mark', 'para');
  expect(await rtCall(page, 'rt.marksOf("sh")')).toEqual(['o_sht#2', 'o_sht']);
  await cmd.click();
  expect(await rtCall(page, 'rt.marksOf("sh")')).toEqual([]);
  await frame(page).locator('[data-testid="task-cmd"][data-cmd="showAnswer"]').click();
  expect(await rtCall(page, 'rt.marksOf("sh")')).toEqual(['o_sht#2', 'o_sht']);
});

test('Tô từ khóa; Nghe từng câu (giọng máy khi chưa có tệp âm) tô câu đang đọc', async ({
  page,
}) => {
  await withShared(page, 'pin');
  await teachLesson(page);
  await num(page, 'sh').click();
  const view = frame(page).getByTestId('shared-view');
  await view.getByTestId('shared-keywords').click();
  await expect(view.getByTestId('shared-keywords')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => (CSS as any).highlights?.get('lt-keyword')?.size ?? -1)).toBe(1);
  await view.getByTestId('shared-listen').click();
  await expect(view.getByTestId('shared-listen')).toHaveAttribute('aria-pressed', 'true');
  await expect(view.locator('[data-oid="o_sht"]')).toHaveAttribute('data-reading', '0');
  const tts = await page.evaluate(() =>
    (window as any).__scPlay.sound.log.filter((x: any) => x.kind === 'tts').map((x: any) => x.src),
  );
  expect(tts[0]).toContain('Giant pandas live');
});

test('Panel Task chung: gán bằng chứng bằng bấm câu; Panel → màn thao tác viền sáng (SPEC §12.2)', async ({
  page,
}) => {
  await withShared(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk3'));
  await expect(panel(page).getByTestId('link-role')).toHaveValue('reading');
  await panel(page).getByTestId('link-goto-evidence').click();
  await expect
    .poll(() => page.evaluate(() => (window as any).__sc.store.getState().layerId))
    .toBe('sh');
  // Nút "Gán bằng chứng…" tự chọn câu hỏi chưa có bằng chứng; kiểm chọn câu t3q1 (đã có 2 đích).
  await panel(page).getByTestId('evidence-question').selectOption('o_t3q:t3q1');
  const sec = panel(page).getByTestId('evidence-text');
  await expect(sec.getByTestId('evidence-sentence')).toHaveCount(6);
  await sec.locator('[data-testid="evidence-sentence"][data-n="0"]').hover();
  await expect(page.getByTestId('panel-hint')).toHaveAttribute('data-hint', 'o_sht');
  await sec.locator('[data-testid="evidence-sentence"][data-n="0"]').click();
  const links = (await layerOf(page, 'tk3')).task.links;
  expect(links.find((l: any) => l.q === 'o_t3q:t3q1').target).toEqual([
    'o_sht#2',
    'o_sht',
    'o_sht#0',
  ]);
  await expect(sec.locator('[data-testid="evidence-sentence"][data-n="0"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('Task trỏ vai trò chưa có trong bài: báo và cho tạo Task chung trống', async ({ page }) => {
  await openSample(page);
  await page.evaluate(() => (window as any).__sc.store.gotoLayer('tk3'));
  // Mục "Liên kết Task chung" thu gọn sẵn khi bài chưa có Task chung và Task chưa có vai trò: mở ra.
  await panel(page).getByRole('button', { name: 'Liên kết Task chung' }).click();
  await panel(page).getByTestId('link-role').selectOption('listening');
  await expect(panel(page).getByTestId('link-missing')).toBeVisible();
  await panel(page).getByTestId('link-create-shared').click();
  const sh = (await layers(page)).find((l) => l.task?.shared?.role === 'listening');
  expect(sh?.name).toBe('Bài nghe');
  await expect(panel(page).getByTestId('link-missing')).toHaveCount(0);
});

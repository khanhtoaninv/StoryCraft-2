// Đợt D–L 4 (docs/KE-HOACH-DOT-D-L.md, bản 0.7.17): quick menu của Task, bảng chọn mẫu Task dạng lưới
// ảnh thu nhỏ, âm phản hồi đúng / sai chọn từ thư viện (formatVersion 6).
import { expect, test, type Page } from '@playwright/test';
import {
  openSection,
  confirmIn,
  course,
  dialog,
  editCourse,
  openSample,
  sampleCourse,
  slide,
} from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const qm = (page: Page) => page.getByTestId('quick-menu');
const tasks = async (page: Page) =>
  (await slide(page)).layers.filter((l: any) => l.kind === 'task');
const presses = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as any).__scPlay.sound.presses);
const quizOf = async (page: Page) =>
  (await slide(page)).layers
    .find((l: any) => l.id === 'tk3')
    .objects.find((o: any) => o.type === 'quizCard');

test('1. Chọn Task: quick menu hiện đúng 5 nút theo thứ tự và ⋯; F6 vào thanh, mũi tên đi giữa các nút', async ({
  page,
}) => {
  await openSample(page);
  await expect(qm(page)).toHaveCount(0);
  await page.locator('[data-layer-row="tk2"]').click();
  await expect(qm(page)).toHaveAttribute('data-ctx', 'task');
  const labels = await qm(page)
    .locator('button')
    .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? e.textContent));
  expect(labels.slice(0, 5)).toEqual([
    'Bố cục Block gốc',
    'Đổi bên',
    'Nhân đôi Task',
    'Ẩn Task khỏi menu',
    'Lưu vào Mẫu của tôi…',
  ]);
  expect(labels).toHaveLength(6);
  await page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });
  await page.keyboard.press('F6');
  await expect(qm(page).locator('button').first()).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(qm(page).locator('button').nth(2)).toBeFocused();
  // Chọn một đối tượng thì thanh đổi sang ngữ cảnh của đối tượng.
  await page.locator('[data-oid-row="o_t2quiz"]').click();
  await expect(qm(page)).not.toHaveAttribute('data-ctx', 'task');
});

test('2. Quick menu Task: Ẩn khỏi menu, Nhân đôi, Bố cục 2 màn rồi Đổi bên', async ({ page }) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  await qm(page).getByRole('button', { name: 'Ẩn Task khỏi menu' }).click();
  expect((await tasks(page)).find((t: any) => t.id === 'tk2').task.hidden).toBe(true);
  await qm(page).getByRole('button', { name: 'Hiện Task trên menu' }).click();
  await qm(page).getByRole('button', { name: 'Nhân đôi Task' }).click();
  expect(await tasks(page)).toHaveLength(5);
  await page.locator('[data-layer-row="tk4"]').click(); // Task 1 màn
  await expect(qm(page).getByRole('button', { name: 'Đổi bên' })).toBeDisabled();
  await qm(page).getByRole('button', { name: 'Bố cục Block gốc' }).click();
  await page
    .getByRole('button', { name: /^2 màn/ })
    .first()
    .click();
  const dlg = dialog(page);
  if (await dlg.count()) await confirmIn(page, 'Đổi bố cục');
  await expect(qm(page).getByRole('button', { name: 'Đổi bên' })).toBeEnabled();
});

test('3. "Lưu vào Mẫu của tôi" từ quick menu: mẫu có trong lưới, nhóm "Mẫu của tôi"', async ({
  page,
}) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  await qm(page).getByRole('button', { name: 'Lưu vào Mẫu của tôi…' }).click();
  const dlg = dialog(page);
  await dlg.getByRole('textbox').fill('Mẫu từ vựng');
  await dlg.getByRole('button', { name: /Lưu/ }).click();
  await page.getByTestId('add-task').click();
  const grid = page.getByTestId('task-template-grid');
  await expect(grid.getByRole('group', { name: 'Mẫu của tôi' })).toContainText('Mẫu từ vựng');
});

test('4. "+ Task" mở lưới 7 mẫu hệ thống có ảnh thu nhỏ; chọn Reading thì thêm Task; Esc đóng', async ({
  page,
}) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  await page.getByTestId('add-task').click();
  const grid = page.getByTestId('task-template-grid');
  await expect(grid).toBeVisible();
  const sys = grid.getByRole('group', { name: 'Mẫu hệ thống' }).getByTestId('task-template');
  await expect(sys).toHaveCount(7);
  await expect(sys.locator('.tpl-thumb')).toHaveCount(7);
  await page.keyboard.press('Escape');
  await expect(grid).toHaveCount(0);
  expect(await tasks(page)).toHaveLength(4);
  await page.getByTestId('add-task').click();
  await page.getByRole('menuitem', { name: 'Reading' }).click();
  const list = await tasks(page);
  expect(list).toHaveLength(5);
  expect(list[4].objects.some((o: any) => o.type === 'quizCard')).toBe(true);
  // "Áp mẫu" ở Panel Task dùng cùng lưới.
  await panel(page).getByText('Mẫu Task').click();
  await panel(page).getByTestId('apply-task-template').click();
  await expect(page.getByTestId('task-template-grid')).toBeVisible();
});

test('5. Course bản 5 có `sound: false`: nhập lên thành bản 6, hai ô âm là "Tắt", khi dạy không phát âm', async ({
  page,
}) => {
  const old = sampleCourse();
  old.formatVersion = 5;
  for (const sc of old.scenes)
    for (const sl of sc.slides)
      for (const l of sl.layers)
        for (const o of l.objects)
          if (o.quiz) o.quiz.feedback = { ...(o.quiz.feedback ?? {}), sound: false };
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles({
    name: 'ban-5.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(old)),
  });
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await expect(page.getByTestId('canvas')).toBeVisible();
  expect((await course(page)).formatVersion).toBe(7);
  const q = await quizOf(page);
  expect(q.quiz.feedback).toMatchObject({ soundCorrect: 'off', soundWrong: 'off' });
  expect('sound' in q.quiz.feedback).toBe(false);
  await page.locator('[data-layer-row="tk3"]').click();
  await page.locator(`[data-oid-row="${q.id}"]`).click();
  await openSection(page, 'Chấm');
  await expect(panel(page).getByTestId('fb-sound-correct')).toHaveValue('off');
  await expect(panel(page).getByTestId('fb-sound-wrong')).toHaveValue('off');
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await frame(page).getByText('Làm ngay Task 3').click();
  await frame(page).getByText('False', { exact: true }).click();
  await frame(page).getByRole('button', { name: 'Submit' }).click();
  expect((await presses(page)).filter((p) => p.startsWith('sfx:'))).toEqual([]);
});

test('6. Đặt âm đúng "Ta-đa": trả lời đúng phát đúng âm đó và có pháo giấy; sai phát âm sai theo theme; không dừng âm đang phát', async ({
  page,
}) => {
  await openSample(page);
  const q = await quizOf(page);
  await editCourse(
    page,
    `for (const sl of d.scenes.flatMap((s) => s.slides)) for (const l of sl.layers) for (const o of l.objects)
       if (o.id === '${q.id}') o.quiz.feedback = { ...(o.quiz.feedback ?? {}), confetti: true };`,
  );
  await page.locator('[data-layer-row="tk3"]').click();
  await page.locator(`[data-oid-row="${q.id}"]`).click();
  await openSection(page, 'Chấm');
  await expect(panel(page).getByTestId('fb-sound-correct')).toHaveValue('theme');
  await panel(page).getByTestId('fb-sound-correct').selectOption('sfx:tada');
  expect((await quizOf(page)).quiz.feedback.soundCorrect).toBe('sfx:tada');
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await frame(page).getByText('Làm ngay Task 3').click();
  // Sai trước (theo theme: buzz), rồi đúng (tada).
  await frame(page).getByText('True', { exact: true }).click();
  await frame(page).getByRole('button', { name: 'Submit' }).click();
  await expect.poll(() => presses(page)).toContain('sfx:buzz');
  const playing = await page.evaluate(() => (window as any).__scPlay.sound.playing);
  await frame(page).getByText('False', { exact: true }).click();
  await frame(page).getByRole('button', { name: 'Submit' }).click();
  await expect.poll(() => presses(page)).toContain('sfx:tada');
  await expect(frame(page).getByTestId('confetti')).toHaveCount(1);
  // Âm phản hồi là tiếng ngắn: không đổi âm đang phát của trình dạy.
  expect(await page.evaluate(() => (window as any).__scPlay.sound.playing)).toBe(playing);
});

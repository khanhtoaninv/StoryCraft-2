// Mốc 10 đợt 11–13 (0.10.19; kế hoạch mốc 10 mục 4.4, 10 đợt 11–13; SPEC §8.9, §11.2, §12.3):
// - Đợt 11: xuất Task → nhập sang bài khác (id mới, ảnh / âm đủ, trigger trỏ đúng, liên kết vai trò còn); mẫu Layer
//   Bài học (lưu, chèn có ô tích chọn Task, mẫu có sẵn Reading); xuất / nhập Mẫu của tôi.
// - Đợt 12: Ctrl K (nhóm Lệnh, Nơi, Mẫu; mũi tên, Enter, Esc).
// - Đợt 13: sửa Task bằng code (JSON sai không áp; CSS cấm bị bỏ; hoàn tác được).
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from './fixtures';
import {
  createCourse,
  dialog,
  editCourse,
  openSample,
  pickFromSplit,
  openSection,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động window.__sc không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const st = (page: Page): Promise<any> =>
  page.evaluate(() => {
    const s = (window as any).__sc.store.getState();
    const sl = s.course.scenes.flatMap((x: any) => x.slides).find((x: any) => x.id === s.slideId);
    return { course: s.course, slide: sl, layerId: s.layerId };
  });
const goto = (page: Page, id: string) =>
  page.evaluate((x) => (window as any).__sc.store.gotoLayer(x), id);

/** Bấm nút tải xuống, trả về nội dung tệp. */
async function download(
  page: Page,
  click: () => Promise<void>,
): Promise<{ name: string; text: string }> {
  const wait = page.waitForEvent('download');
  await click();
  const d = await wait;
  return { name: d.suggestedFilename(), text: readFileSync((await d.path())!, 'utf8') };
}
/** Bấm nút mở hộp chọn tệp, đưa tệp vào. */
async function upload(page: Page, click: () => Promise<void>, name: string, text: string) {
  const wait = page.waitForEvent('filechooser');
  await click();
  await (await wait).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
}
/** Course mới có một Layer Bài học trống, Panel đang ở bài học. */
async function freshLesson(page: Page, title = 'Course đích') {
  await createCourse(page, title);
  await pickFromSplit(page, 'Layer mới', 'Bài học');
  await expect(panel(page).getByTestId('task-list')).toBeVisible();
}

// ---------- Đợt 11 ----------

test.describe('đợt 11: xuất / nhập Task', () => {
  test('xuất Task (kèm Task chung theo vai trò) → nhập bài khác: id mới, tài nguyên đủ, trigger, vai trò', async ({
    page,
  }) => {
    await openSample(page);
    // Task chung "Bài đọc" vai trò reading; tk1 trỏ vai trò reading.
    await editCourse(
      page,
      `const sl = d.scenes[0].slides[0];
       const tk2 = sl.layers.find((l) => l.id === 'tk2');
       tk2.task = { ...(tk2.task || {}), shared: { mode: 'pin', role: 'reading' } };
       const tk1 = sl.layers.find((l) => l.id === 'tk1');
       tk1.task = { ...(tk1.task || {}), links: [{ q: '@role', target: ['reading'] }] };`,
    );
    await goto(page, 'tk1');
    await openSection(page, 'Xuất / Code');
    const file = await download(page, () => panel(page).getByTestId('export-task').click());
    expect(file.name).toMatch(/\.task\.json$/);
    const data = JSON.parse(file.text);
    expect(data.storycraft).toBe('task');
    expect(data.layers.map((l: any) => l.id)).toEqual(['tk1', 'tk2', 'ly_hint']);
    const src = await st(page);

    await freshLesson(page);
    const before = await st(page);
    const lessonId = before.slide.layers.find((l: any) => l.kind === 'lesson').id;
    await upload(page, () => panel(page).getByTestId('import-task').click(), file.name, file.text);
    await expect
      .poll(async () => (await st(page)).slide.layers.filter((l: any) => l.kind === 'task').length)
      .toBe(2);
    const after = await st(page);
    const tasks = after.slide.layers.filter((l: any) => l.kind === 'task');
    const oldIds = new Set(
      src.slide.layers.flatMap((l: any) => [l.id, ...l.objects.map((o: any) => o.id)]),
    );
    for (const l of after.slide.layers.filter(
      (x: any) => !before.slide.layers.some((b: any) => b.id === x.id),
    )) {
      expect(oldIds.has(l.id)).toBe(false);
      for (const o of l.objects) expect(oldIds.has(o.id)).toBe(false);
    }
    expect(tasks.every((t: any) => t.parent === lessonId)).toBe(true);
    const look = tasks.find((t: any) => t.name === 'Look and say');
    expect(look.task.links.find((x: any) => x.q === '@role').target).toEqual(['reading']);
    expect(tasks.find((t: any) => t.name === 'Words').task.shared.role).toBe('reading');
    // Layer phụ trỏ đúng đối tượng mới; trigger có nguồn / đích là bản mới.
    const hint = after.slide.layers.find((l: any) => l.name === 'Gợi ý (Task 1)');
    expect(look.objects.some((o: any) => o.id === hint.owner)).toBe(true);
    const ids = new Set(
      after.slide.layers.flatMap((l: any) => [l.id, ...l.objects.map((o: any) => o.id)]),
    );
    expect(after.slide.triggers.length).toBeGreaterThan(0);
    for (const t of after.slide.triggers) {
      expect(ids.has(t.source)).toBe(true);
      if (t.target) expect(ids.has(t.target)).toBe(true);
    }
    // Ảnh / âm đủ: mọi asset: trỏ tới đều có trong thư viện.
    const refs = [...JSON.stringify(tasks).matchAll(/asset:([A-Za-z0-9_-]+)/g)].map((m) => m[1]);
    expect(refs.length).toBeGreaterThan(0);
    for (const r of refs) expect(after.course.library[r]).toBeTruthy();
  });

  test('tệp sai: báo lỗi, không đổi gì', async ({ page }) => {
    await freshLesson(page);
    const before = await st(page);
    await upload(
      page,
      () => panel(page).getByTestId('import-task').click(),
      'x.task.json',
      '{"storycraft":"task","formatVersion":9,"layers":[],"triggers":[]}',
    );
    await expect(dialog(page)).toContainText('formatVersion');
    await dialog(page).getByRole('button', { name: 'Đóng' }).click();
    expect((await st(page)).slide.layers.length).toBe(before.slide.layers.length);
  });
});

test.describe('đợt 11: mẫu Layer Bài học', () => {
  test('lưu bài học vào Mẫu của tôi rồi chèn sang bài khác, Task bỏ tích không chèn', async ({
    page,
  }) => {
    await openSample(page);
    await goto(page, 'ly_lesson');
    await openSection(page, 'Mẫu bài học');
    await panel(page).getByTestId('save-lesson-template').click();
    await dialog(page).getByLabel('Tên mẫu').fill('Bài mẫu 4 Task');
    await dialog(page).getByRole('button', { name: 'Lưu mẫu' }).click();
    await expect(dialog(page)).toHaveCount(0);

    await freshLesson(page);
    await openSection(page, 'Mẫu bài học');
    await panel(page).getByTestId('insert-lesson-template').click();
    const lib = page.getByTestId('template-library');
    await lib.getByTestId('lib-item').filter({ hasText: 'Bài mẫu 4 Task' }).click();
    const checks = dialog(page).getByRole('checkbox');
    await expect(checks).toHaveCount(4);
    await checks.nth(1).uncheck();
    await dialog(page).getByRole('button', { name: 'Chèn', exact: true }).click();
    await expect
      .poll(async () =>
        (await st(page)).slide.layers.filter((l: any) => l.kind === 'task').map((l: any) => l.name),
      )
      .toEqual(['Look and say', 'Practice', 'Quiz']);
  });

  test('mẫu có sẵn Reading: Task chung Bài đọc và 5 Task trỏ vai trò', async ({ page }) => {
    await freshLesson(page);
    await openSection(page, 'Mẫu bài học');
    await panel(page).getByTestId('insert-lesson-template').click();
    await page.getByTestId('template-library').locator('[data-key="lt:reading"]').click();
    await dialog(page).getByRole('button', { name: 'Chèn', exact: true }).click();
    await expect
      .poll(async () => (await st(page)).slide.layers.filter((l: any) => l.kind === 'task').length)
      .toBe(6);
    const tasks = (await st(page)).slide.layers.filter((l: any) => l.kind === 'task');
    expect(tasks[0].task.shared).toEqual({ mode: 'pin', role: 'reading' });
    expect(tasks.map((t: any) => t.name)).toEqual([
      'Bài đọc',
      'Warm up',
      'Từ mới',
      'Đọc lướt',
      'Đọc chi tiết',
      'Thảo luận',
    ]);
  });

  test('xuất Mẫu của tôi (.mau.json) rồi nhập lại: thêm mẫu, kèm tài nguyên', async ({ page }) => {
    await openSample(page);
    await goto(page, 'tk1');
    await openSection(page, 'Mẫu Task');
    await panel(page).getByTestId('save-task-template').click();
    await dialog(page).getByRole('button', { name: /Lưu/ }).last().click();
    await expect(dialog(page)).toHaveCount(0);
    await page
      .getByRole('button', { name: /Thư viện mẫu/ })
      .first()
      .click();
    const lib = page.getByTestId('template-library');
    const file = await download(page, () => lib.getByTestId('export-templates').click());
    expect(file.name).toBe('mau-cua-toi.mau.json');
    const data = JSON.parse(file.text);
    expect(data.storycraft).toBe('templates');
    expect(Object.keys(data.templates[0].assets ?? {}).length).toBeGreaterThan(0);
    const mine = () =>
      page.evaluate(() =>
        (window as any).__sc.templates.storage.list().then((l: any[]) => l.length),
      );
    const n = await mine();
    await upload(page, () => lib.getByTestId('import-templates').click(), file.name, file.text);
    await expect.poll(mine).toBe(n + data.templates.length);
  });
});

// ---------- Đợt 12: Ctrl K ----------

test.describe('đợt 12: ô lệnh nhanh Ctrl K', () => {
  test('nhóm Lệnh, Nơi, Mẫu; mũi tên, Enter, Esc', async ({ page }) => {
    await openSample(page);
    await page.keyboard.press('Control+k');
    const box = page.getByTestId('cmdk');
    await expect(box).toBeVisible();
    await expect(page.getByTestId('cmdk-input')).toBeFocused();
    // Esc đóng.
    await page.keyboard.press('Escape');
    await expect(box).toHaveCount(0);
    // Lệnh: Thêm slide.
    const slides = async () => (await st(page)).course.scenes.flatMap((s: any) => s.slides).length;
    const n = await slides();
    await page.keyboard.press('Control+k');
    await page.getByTestId('cmdk-input').fill('them slide');
    await expect(page.getByTestId('cmdk-item').first()).toHaveAttribute('data-group', 'Lệnh');
    await page.keyboard.press('Enter');
    await expect.poll(slides).toBe(n + 1);
    // Nơi: nhảy tới Task theo tên (mũi tên chọn rồi Enter).
    await page.keyboard.press('Control+k');
    await page.getByTestId('cmdk-input').fill('practice');
    const items = page.getByTestId('cmdk-item');
    await expect(items.filter({ hasText: 'Practice' }).first()).toHaveAttribute(
      'data-group',
      'Nơi',
    );
    const idx = await items.evaluateAll((els) =>
      els.findIndex((e) => e.textContent?.startsWith('Practice')),
    );
    for (let i = 0; i < idx; i++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await st(page)).layerId).toBe('tk3');
    // Mẫu: có nhóm Mẫu khi tìm tên mẫu.
    await page.keyboard.press('Control+k');
    await page.getByTestId('cmdk-input').fill('reading');
    await expect(page.getByTestId('cmdk-group').filter({ hasText: 'Mẫu' })).toHaveCount(1);
    await page.keyboard.press('Escape');
  });

  test('chèn mẫu bằng Ctrl K: Ctrl K, gõ tên, Enter, Chèn (≤ 3 bước)', async ({ page }) => {
    await freshLesson(page);
    await page.keyboard.press('Control+k');
    await page.getByTestId('cmdk-input').fill('Reading');
    await expect(page.getByTestId('cmdk-item').first()).toHaveAttribute('data-group', 'Mẫu');
    await page.keyboard.press('Enter');
    await dialog(page).getByRole('button', { name: 'Chèn', exact: true }).click();
    await expect
      .poll(async () => (await st(page)).slide.layers.filter((l: any) => l.kind === 'task').length)
      .toBe(6);
  });
});

// ---------- Đợt 13: sửa Task bằng code ----------

test.describe('đợt 13: sửa Task bằng code', () => {
  const open = async (page: Page) => {
    await openSample(page);
    await goto(page, 'tk3');
    await openSection(page, 'Xuất / Code');
    await panel(page).getByTestId('task-code').click();
    await expect(page.getByTestId('task-code-dialog')).toBeVisible();
  };
  const taskName = async (page: Page) =>
    (await st(page)).slide.layers.find((l: any) => l.id === 'tk3').name;

  test('Nội dung: JSON sai không áp; JSON đúng áp được và hoàn tác được', async ({ page }) => {
    await open(page);
    const area = page.getByTestId('task-code-json');
    const text = await area.inputValue();
    await area.fill(text.replace('"name": "Practice",', '"name": "Practice",,'));
    await page.getByTestId('task-code-apply').click();
    await expect(page.getByTestId('task-code-errors')).toContainText('Dòng 2');
    expect(await taskName(page)).toBe('Practice');
    await area.fill(text.replace('"name": "Practice"', '"name": "Luyện tập"'));
    await page.getByTestId('task-code-apply').click();
    await expect(page.getByTestId('task-code-errors')).toHaveCount(0);
    expect(await taskName(page)).toBe('Luyện tập');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Control+z');
    await expect.poll(() => taskName(page)).toBe('Practice');
  });

  test('Trình bày: CSS trong khung Task, dòng cấm bị bỏ và báo, hoàn tác được', async ({
    page,
  }) => {
    await open(page);
    await page.getByRole('tab', { name: 'Trình bày' }).click();
    await page
      .getByTestId('task-code-css')
      .fill(
        '@import "x.css";\n.lt-obj {\n  opacity: 0.9;\n  position: fixed;\n  color: red;\n  outline: 2px solid var(--t-accent);\n}',
      );
    await page.getByTestId('task-code-apply').click();
    const issues = page.getByTestId('task-css-issues');
    await expect(issues).toContainText('Dòng 1');
    await expect(issues).toContainText('Dòng 4');
    await expect(issues).toContainText('Dòng 5');
    await page.keyboard.press('Escape');
    const css = page.locator('[data-layer="tk3"] style[data-testid="task-css"]');
    await expect(css).toHaveCount(1);
    const text = (await css.textContent()) ?? '';
    expect(text).toContain('[data-layer="tk3"] .lt-obj');
    expect(text).toContain('opacity: 0.9');
    expect(text).toContain('var(--t-accent)');
    expect(text).not.toContain('fixed');
    expect(text).not.toContain('import');
    expect(text).not.toContain('red');
    await page.keyboard.press('Control+z');
    await expect(css).toHaveCount(0);
  });
});

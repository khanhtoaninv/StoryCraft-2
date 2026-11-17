// Mốc 7 · đợt 7.3 · trình soạn Layer Bài học và Task (DE-XUAT-KE-HOACH-MOC-7.md mục 6, SPEC §6.5–6.8):
// cây lồng ở thanh bên, khung bài học trên màn thao tác, thêm / nhân đôi / xóa / đổi thứ tự Task,
// khung nội dung, mẫu bố cục, giữ ngữ cảnh khi đổi Task, nhân đôi slide.
import { expect, test, type Page } from '@playwright/test';
import {
  canvas,
  confirmIn,
  course,
  createCourse,
  dialog,
  objs,
  openSample,
  pickFromSplit,
  slide,
  state,
} from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const layers = (page: Page) => page.getByTestId('sb-layers');
const row = (page: Page, id: string) => page.locator(`[data-layer-row="${id}"]`);
const nums = (page: Page) => canvas(page).getByTestId('lesson-num');
const taskIds = async (page: Page, lessonId = 'ly_lesson'): Promise<string[]> =>
  (await slide(page)).layers
    .filter((l: any) => l.kind === 'task' && l.parent === lessonId)
    .map((l: any) => l.id);
const layerIds = async (page: Page): Promise<string[]> =>
  (await slide(page)).layers.map((l: any) => l.id);
const toastText = (page: Page) => page.locator('.ui-toast').last();
/** Bấm chỗ không phải ô nhập để phím tắt chạy. */
const focusStage = (page: Page) =>
  page.getByTestId('breadcrumb').click({ position: { x: 2, y: 2 } });

test('1. Cây lồng ở thanh bên; chọn Task thì màn thao tác hiện khung bài học với Task đó', async ({
  page,
}) => {
  await openSample(page);
  // Bài 1: nền, bài học, 4 Task, 2 layer phụ của Task.
  await expect(layers(page).getByTestId('layer-row')).toHaveCount(8);
  await expect(layers(page).getByTestId('info-row')).toHaveText(['Lesson plan', 'Take note']);
  // Thứ tự trong cây: bài học › Task 1 › layer phụ của Task 1 › Task 2 › layer phụ của Task 2 › Task 3, 4 › nền.
  const order = await layers(page)
    .getByTestId('layer-row')
    .evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.layerRow));
  expect(order).toEqual([
    'ly_lesson',
    'tk1',
    'ly_hint',
    'tk2',
    'ly_quiz',
    'tk3',
    'tk4',
    'ly_base1',
  ]);
  await expect(row(page, 'tk3')).toHaveAttribute('data-task-row', '3');
  await expect(row(page, 'tk4')).toContainText('Quiz');
  // Đang soạn layer nền: chưa có khung bài học.
  await expect(canvas(page).getByTestId('lesson-shell')).toHaveCount(0);

  await row(page, 'tk2').click();
  expect((await state(page)).layerId).toBe('tk2');
  await expect(canvas(page).getByTestId('lesson-shell')).toBeVisible();
  await expect(canvas(page).getByTestId('lesson-frame')).toBeVisible();
  await expect(canvas(page).locator('[data-layer="tk2"]')).toBeVisible();
  await expect(canvas(page).locator('[data-layer="tk1"]')).toHaveCount(0);
  await expect(nums(page)).toHaveCount(4);
  await expect(nums(page).nth(1)).toHaveAttribute('aria-current', 'true');
  await expect(canvas(page).getByTestId('lesson-title')).toHaveCount(0);
  await expect(page.getByTestId('breadcrumb')).toContainText('Bài học');

  // Bấm nút số trên màn thao tác: đổi Task.
  await nums(page).nth(2).click();
  expect((await state(page)).layerId).toBe('tk3');
  await expect(canvas(page).locator('[data-layer="tk3"]')).toBeVisible();
  await expect(canvas(page).locator('[data-layer="tk2"]')).toHaveCount(0);
  // Panel Task: không có các mục không áp dụng (đọc từ sổ đăng ký).
  await expect(panel(page).getByText('Bố cục Block gốc')).toBeVisible();
  await expect(panel(page).getByText('Ẩn layer khác', { exact: true })).toHaveCount(0);
  await expect(panel(page).getByText('Nút ✕', { exact: true })).toHaveCount(0);

  // Bấm dòng bài học ở thanh bên: chọn layer bài học (Panel khung chung), Task đầu hiện mờ.
  await row(page, 'ly_lesson').click();
  expect((await state(page)).layerId).toBe('ly_lesson');
  await expect(panel(page).getByLabel('Tên bài', { exact: true })).toHaveCount(0);
  await expect(panel(page).getByText('Khung chung')).toBeVisible();
  await expect(canvas(page).locator('[data-layer="tk1"]')).toBeVisible();

  // Bấm chỗ trống trong Task (Block gốc) không chọn Block gốc; Panel vẫn là Panel Task.
  await row(page, 'tk4').click();
  const box = (await canvas(page).getByTestId('lesson-frame').boundingBox())!;
  await page.mouse.click(box.x + box.width - 12, box.y + box.height - 12);
  expect((await state(page)).sel).toEqual([]);
  await expect(panel(page).getByText('Bố cục Block gốc')).toBeVisible();
});

test('2. Thêm Task từ mẫu; kéo đổi thứ tự (menu số cập nhật); kéo ra khỏi cha bị từ chối', async ({
  page,
}) => {
  await openSample(page);
  await layers(page).getByTestId('add-task').click();
  await expect(page.getByRole('menuitem', { name: 'Quiz tính điểm' })).toBeVisible();
  await page.getByRole('menuitem', { name: 'Reading', exact: true }).click();
  const ids = await taskIds(page);
  expect(ids).toHaveLength(5);
  const st = await state(page);
  expect(st.layerId).toBe(ids[4]);
  const made = await objs(page);
  expect(made[0]).toMatchObject({ type: 'block', locked: true, x: 320, y: 170, w: 1280, h: 740 });
  expect(made.map((o) => o.type)).toEqual(
    expect.arrayContaining(['text', 'contentCard', 'quizCard']),
  );
  expect(made.filter((o) => (o.parent ?? null) === null)).toHaveLength(1);
  await expect(nums(page)).toHaveCount(5);
  await expect(row(page, ids[4])).toHaveAttribute('data-task-row', '5');
  // Một bước hoàn tác.
  await focusStage(page);
  await page.keyboard.press('Control+z');
  expect(await taskIds(page)).toHaveLength(4);
  await page.keyboard.press('Control+y');
  expect(await taskIds(page)).toHaveLength(5);

  // Kéo Task 3 lên trước Task 1.
  await row(page, 'tk3').dragTo(row(page, 'tk1'));
  expect((await taskIds(page)).slice(0, 4)).toEqual(['tk3', 'tk1', 'tk2', 'tk4']);
  await expect(row(page, 'tk3')).toHaveAttribute('data-task-row', '1');
  await row(page, 'tk3').click();
  await expect(nums(page).first()).toHaveAttribute('data-task', 'tk3');
  await expect(nums(page).first()).toHaveAttribute('aria-current', 'true');

  // Kéo Task ra khỏi bài học (thả lên layer nền): từ chối, thứ tự giữ nguyên.
  const before = await layerIds(page);
  await row(page, 'tk1').dragTo(row(page, 'ly_base1'));
  await expect(toastText(page)).toContainText('Task chỉ đổi thứ tự trong cùng bài học');
  expect(await layerIds(page)).toEqual(before);
});

test('3. Nhân đôi Task, xóa Task, xóa bài học: đúng hậu quả, Ctrl Z trả đủ trong một bước', async ({
  page,
}) => {
  await openSample(page);
  const sl0 = await slide(page);
  expect(sl0.layers).toHaveLength(8);
  expect(sl0.triggers).toHaveLength(5);

  // Nhân đôi Task 1: bản sao đứng ngay sau, kèm layer phụ "Gợi ý" và 2 trigger có nguồn trong Task.
  await row(page, 'tk1').hover();
  await row(page, 'tk1').getByRole('button', { name: 'Nhân đôi Task' }).click();
  const sl1 = await slide(page);
  expect(sl1.layers).toHaveLength(10);
  expect(sl1.triggers).toHaveLength(7);
  const tasks = await taskIds(page);
  expect(tasks[0]).toBe('tk1');
  expect(tasks[2]).toBe('tk2');
  const copy = sl1.layers.find((l: any) => l.id === tasks[1]);
  expect(copy.name).toBe('Look and say (bản sao)');
  const copyIds = new Set(copy.objects.map((o: any) => o.id));
  const sub = sl1.layers.filter((l: any) => l.owner && copyIds.has(l.owner));
  expect(sub).toHaveLength(1);
  expect(sl1.triggers.filter((t: any) => t.target === sub[0].id)).toHaveLength(1);
  await expect(nums(page)).toHaveCount(5);
  await focusStage(page);
  await page.keyboard.press('Control+z');
  expect((await slide(page)).layers).toHaveLength(8);
  expect((await slide(page)).triggers).toHaveLength(5);

  // Layer bài học không nhân đôi được trong cùng slide.
  await row(page, 'ly_lesson').getByRole('button', { name: 'Nhân đôi layer' }).click();
  await expect(toastText(page)).toContainText('Nhân đôi slide');
  expect((await slide(page)).layers).toHaveLength(8);

  // Xóa Task 2: hỏi, nêu layer phụ và trigger.
  await row(page, 'tk2').hover();
  await row(page, 'tk2').getByRole('button', { name: 'Xóa Task' }).click();
  await expect(dialog(page)).toContainText('Xóa Task "Words"');
  await expect(dialog(page)).toContainText('Layer phụ "Quiz (Animals)"');
  await expect(dialog(page)).toContainText('1 trigger');
  await confirmIn(page, 'Xóa');
  expect(await layerIds(page)).toEqual(['ly_base1', 'ly_lesson', 'tk1', 'tk3', 'tk4', 'ly_hint']);
  expect((await slide(page)).triggers).toHaveLength(4);
  await focusStage(page);
  await page.keyboard.press('Control+z');
  expect((await slide(page)).layers).toHaveLength(8);
  expect((await slide(page)).triggers).toHaveLength(5);

  // Xóa bài học: hỏi, nêu số Task, layer phụ, trigger; mất cả cây; hoàn tác một bước.
  await row(page, 'ly_lesson').getByRole('button', { name: 'Xóa layer' }).click();
  await expect(dialog(page)).toContainText('4 Task của bài học sẽ mất');
  await expect(dialog(page)).toContainText('Layer phụ "Gợi ý (Task 1)"');
  await expect(dialog(page)).toContainText('5 trigger');
  await confirmIn(page, 'Xóa');
  expect(await layerIds(page)).toEqual(['ly_base1']);
  expect((await slide(page)).triggers).toHaveLength(0);
  await focusStage(page);
  await page.keyboard.press('Control+z');
  expect(await layerIds(page)).toEqual(sl0.layers.map((l: any) => l.id));
  expect((await slide(page)).triggers).toHaveLength(5);
});

test('4. Đổi khung nội dung của bài học: Block gốc của mọi Task theo, một bước hoàn tác', async ({
  page,
}) => {
  await openSample(page);
  await row(page, 'ly_lesson').click();
  await panel(page).getByRole('button', { name: 'Khung cắt (khung nội dung)' }).click();
  await panel(page).getByLabel('W', { exact: true }).fill('1200');
  await panel(page).getByLabel('W', { exact: true }).press('Enter');
  const roots = async () =>
    (await slide(page)).layers
      .filter((l: any) => l.kind === 'task')
      .map((l: any) => ({
        x: l.objects[0].x,
        y: l.objects[0].y,
        w: l.objects[0].w,
        h: l.objects[0].h,
      }));
  const want = { x: 300, y: 150, w: 1200, h: 780 };
  expect((await slide(page)).layers[1].box).toEqual(want);
  // Block gốc của Task cách 4 cạnh khung một lề 20 (bản 7).
  const root = { x: want.x + 20, y: want.y + 20, w: want.w - 40, h: want.h - 40 };
  expect(await roots()).toEqual([root, root, root, root]);
  const frame = (await canvas(page).getByTestId('lesson-frame').boundingBox())!;
  const cv = (await canvas(page).boundingBox())!;
  expect(frame.width / cv.width).toBeCloseTo(1200 / 1920, 2);
  await focusStage(page);
  await page.keyboard.press('Control+z');
  const old = { ...want, w: 1320 };
  expect((await slide(page)).layers[1].box).toEqual(old);
  const oldRoot = { x: old.x + 20, y: old.y + 20, w: old.w - 40, h: old.h - 40 };
  expect(await roots()).toEqual([oldRoot, oldRoot, oldRoot, oldRoot]);
});

test('5. Mẫu bố cục: đổi cây Block thì hỏi; đối tượng tự do giữ chỗ; Đổi bên', async ({ page }) => {
  await openSample(page);
  await row(page, 'tk3').click();
  const preset = (id: string) => panel(page).locator(`[data-preset="${id}"]`);
  await expect(preset('one')).toHaveAttribute('aria-pressed', 'true');
  const free0 = (await objs(page)).find((o) => o.name === 'Nhãn tự do');
  const count0 = (await objs(page)).length;

  // 1 màn → 2 màn 50/50: cây Block đổi nên hỏi; Hủy thì không đổi gì.
  await preset('two-50').click();
  await expect(dialog(page)).toContainText('Không đối tượng nào bị mất');
  await dialog(page).getByRole('button', { name: 'Thôi' }).click();
  expect(await objs(page)).toHaveLength(count0);
  await preset('two-50').click();
  await confirmIn(page, 'Đổi bố cục');
  await expect(preset('two-50')).toHaveAttribute('aria-pressed', 'true');
  let list = await objs(page);
  expect(list).toHaveLength(count0 + 2);
  const root = list[0];
  const panes = list
    .filter((o) => o.parent === root.id && !o.free)
    .sort((a, b) => a.order - b.order);
  expect(panes.map((p) => p.name)).toEqual(['Màn trái', 'Màn phải']);
  // Nội dung trong luồng vào màn trái; đối tượng tự do giữ nguyên cha và vị trí.
  expect(list.find((o) => o.name === 'Quiz Card').parent).toBe(panes[0].id);
  const free1 = list.find((o) => o.name === 'Nhãn tự do');
  expect(free1).toMatchObject({ parent: root.id, free: true, x: free0.x, y: free0.y });

  // Đổi tỉ lệ: cây Block không đổi nên không hỏi.
  await preset('two-30').click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(preset('two-30')).toHaveAttribute('aria-pressed', 'true');
  // Đổi bên: hai màn đổi chỗ kèm bề rộng (30/70 thành 70/30).
  await panel(page).getByTestId('swap-panes').click();
  await expect(preset('two-70')).toHaveAttribute('aria-pressed', 'true');
  list = await objs(page);
  expect(list.find((o) => o.id === panes[0].id).order).toBe(1);

  // Về 1 màn: hỏi; nội dung trở lại Block gốc, không mất đối tượng nào.
  await preset('one').click();
  await confirmIn(page, 'Đổi bố cục');
  list = await objs(page);
  expect(list).toHaveLength(count0);
  expect(list.find((o) => o.name === 'Quiz Card').parent).toBe(root.id);
  expect(list.find((o) => o.name === 'Nhãn tự do')).toMatchObject({ x: free0.x, y: free0.y });

  // Chèn từ Panel Task: vào luồng của Block gốc (không tự do); bật "Chèn dạng tự do" thì đặt tự do.
  await panel(page).getByRole('button', { name: 'Text', exact: true }).click();
  let added = (await objs(page)).at(-1);
  expect(added.parent).toBe(root.id);
  expect(added.free).toBeFalsy();
  await page.evaluate(() => (window as any).__sc.store.select([], { scope: null }));
  await panel(page).getByRole('switch', { name: 'Chèn dạng tự do' }).click();
  await panel(page).getByRole('button', { name: 'Nút', exact: true }).click();
  added = (await objs(page)).at(-1);
  expect(added).toMatchObject({ type: 'button', parent: root.id, free: true });
});

test('6. Alt + ↓ / ↑ đổi Task, giữ đối tượng cùng tên và phần của card; không có thì báo ngắn', async ({
  page,
}) => {
  await openSample(page);
  await row(page, 'tk3').click();
  // Chọn Quiz Card của Task 3 và phần "Câu hỏi" của nó.
  await page.evaluate(() => {
    const { store } = (window as any).__sc;
    const q = store.layer.objects.find((o: any) => o.type === 'quizCard');
    store.select([q.id], { scope: q.parent, part: 'q' });
  });
  await focusStage(page);
  await page.keyboard.press('Alt+ArrowDown');
  let st = await page.evaluate(() => (window as any).__sc.store.getState());
  expect(st.layerId).toBe('tk4');
  const q4 = (await objs(page)).find((o) => o.type === 'quizCard');
  expect(st.sel).toEqual([q4.id]);
  expect(st.part).toBe('q');
  // Đang ở phần của card: Panel cấp con, đường dẫn có tên card.
  await expect(panel(page).getByTestId('breadcrumb')).toContainText('Quiz Card');
  await expect(panel(page).getByTestId('sub-title')).toHaveText(/^Câu 1/);
  // Task cuối: Alt + ↓ không đi đâu.
  await page.keyboard.press('Alt+ArrowDown');
  expect((await state(page)).layerId).toBe('tk4');

  // Lên Task 3 (có Quiz Card), rồi Task 2 (không có): chọn cả Task và báo ngắn.
  await page.keyboard.press('Alt+ArrowUp');
  expect((await state(page)).layerId).toBe('tk3');
  expect((await state(page)).sel).toHaveLength(1);
  await page.keyboard.press('Alt+ArrowUp');
  st = await page.evaluate(() => (window as any).__sc.store.getState());
  expect(st.layerId).toBe('tk2');
  expect(st.sel).toEqual([]);
  await expect(toastText(page)).toContainText('không có "Quiz Card" tương ứng');
  await expect(panel(page).getByText('Bố cục Block gốc')).toBeVisible();
  // Ngoài bài học, Alt + mũi tên không đổi layer.
  await row(page, 'ly_base1').click();
  await focusStage(page);
  await page.keyboard.press('Alt+ArrowDown');
  expect((await state(page)).layerId).toBe('ly_base1');
});

test('7. Nhân đôi slide chứa bài học: Task giữ đúng parent, bài học bản sao độc lập', async ({
  page,
}) => {
  await openSample(page);
  await page.locator('[data-slide="sl1"]').hover();
  await page.locator('[data-slide="sl1"]').getByRole('button', { name: 'Nhân đôi slide' }).click();
  const st = await state(page);
  expect(st.slideId).not.toBe('sl1');
  const copy = await slide(page);
  const lesson = copy.layers.find((l: any) => l.kind === 'lesson');
  expect(lesson.id).not.toBe('ly_lesson');
  const tasks = copy.layers.filter((l: any) => l.kind === 'task');
  expect(tasks).toHaveLength(4);
  expect(tasks.every((t: any) => t.parent === lesson.id)).toBe(true);
  // Layer phụ và trigger trỏ lại đúng bản sao.
  const objIds = new Set(copy.layers.flatMap((l: any) => l.objects.map((o: any) => o.id)));
  const layerSet = new Set(copy.layers.map((l: any) => l.id));
  for (const l of copy.layers) if (l.owner) expect(objIds.has(l.owner)).toBe(true);
  for (const t of copy.triggers) {
    if (t.source) expect(objIds.has(t.source) || layerSet.has(t.source)).toBe(true);
    if (t.target) expect(objIds.has(t.target) || layerSet.has(t.target)).toBe(true);
  }
  // Cây lồng và khung bài học chạy trên bản sao.
  await expect(layers(page).getByTestId('layer-row')).toHaveCount(8);
  await row(page, tasks[1].id).click();
  await expect(canvas(page).getByTestId('lesson-shell')).toHaveAttribute('data-lesson', lesson.id);
  // Sửa bản sao không đụng bản gốc.
  await row(page, lesson.id).click();
  await row(page, tasks[0].id).hover();
  await row(page, tasks[0].id).getByRole('button', { name: 'Xóa Task' }).click();
  await confirmIn(page, 'Xóa');
  const c = await course(page);
  const orig = c.scenes[0].slides[0];
  expect(orig.id).toBe('sl1');
  expect(orig.layers.find((l: any) => l.id === 'ly_lesson').lesson.title).not.toBe('Bản sao');
  expect(orig.layers.filter((l: any) => l.kind === 'task')).toHaveLength(4);
  expect(c.scenes[0].slides[1].layers.filter((l: any) => l.kind === 'task')).toHaveLength(3);
});

test('8. Tạo bài học mới từ "Layer mới ▾"; mỗi slide một bài học; trigger "Mở Task"', async ({
  page,
}) => {
  await createCourse(page, 'Bài học mới');
  await pickFromSplit(page, 'Layer mới', 'Bài học');
  const sl = await slide(page);
  const lesson = sl.layers.find((l: any) => l.kind === 'lesson');
  expect(lesson).toBeTruthy();
  expect((await state(page)).layerId).toBe(lesson.id);
  await expect(canvas(page).getByTestId('lesson-shell')).toBeVisible();
  await expect(nums(page)).toHaveCount(0);
  // Slide đã có bài học: mục "Bài học" mờ.
  await page.getByTestId('toolbar').getByRole('button', { name: 'Danh sách Layer mới' }).click();
  await expect(page.getByRole('menuitem', { name: 'Bài học', exact: true })).toBeDisabled();
  await expect(page.getByRole('menuitem', { name: 'Task', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');

  // "+ Task từ mẫu" ở Panel bài học: mẫu Tự do có Block gốc và Text tiêu đề.
  await panel(page).getByTestId('panel-add-task').click();
  await page.getByRole('menuitem', { name: 'Tự do', exact: true }).click();
  await expect(nums(page)).toHaveCount(1);
  const t1 = (await state(page)).layerId;
  const made = await objs(page);
  expect(made.map((o) => o.type)).toEqual(['block', 'text']);
  await row(page, lesson.id).click();
  await panel(page).getByTestId('panel-add-task').click();
  await page.getByRole('menuitem', { name: 'True / False', exact: true }).click();
  await expect(nums(page)).toHaveCount(2);
  const t2 = (await state(page)).layerId;

  // Layer nền: thêm Nút, trigger "Mở Task" chọn được Task đích.
  await row(page, sl.layers[0].id).click();
  await page.getByTestId('toolbar').getByRole('button', { name: 'Nút', exact: true }).click();
  await page.evaluate(
    ([target]) => {
      const { store } = (window as any).__sc;
      const s = store.getState();
      store.edit('dựng dữ liệu kiểm', (d: any) => {
        d.scenes[0].slides[0].triggers.push({
          id: 't_open',
          event: 'click',
          source: s.sel[0],
          action: 'openTask',
          target,
          value: null,
          conds: [],
        });
      });
    },
    [t2],
  );
  const action = panel(page).getByTestId('trig-action').first();
  await expect(action).toHaveValue('openTask');
  await expect(action.locator('option[value="openTask"]')).toBeEnabled();
  const target = panel(page).getByTestId('trig-target').first();
  await expect(target).toHaveValue(t2);
  await target.selectOption(t1);
  expect((await slide(page)).triggers[0].target).toBe(t1);
});

// Đợt D–L 2 (docs/KE-HOACH-DOT-D-L.md, bản 0.7.15): bố cục mặc định của khung bài học (lề 30, cột 80,
// hở 30; hai cột thẳng mép trên; menu Task trong khung; bỏ tên bài) và khung nổi bằng khung bài học.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { createCourse, openSample, slide } from './helpers';

test.use({ viewport: { width: 1600, height: 900 } });

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

const panel = (page: Page) => page.getByTestId('panel');
const frame = (page: Page) => page.getByTestId('play-frame');
const lesson = async (page: Page) =>
  (await slide(page)).layers.find((l: any) => l.kind === 'lesson');
/** Hình học theo đơn vị logic (khung 1920 × 1080) của `el` so với khung bài học `shell`. */
async function logical(shell: Locator, el: Locator) {
  const s = (await shell.boundingBox())!;
  const r = (await el.boundingBox())!;
  const k = s.width / 1920;
  return {
    x: (r.x - s.x) / k,
    y: (r.y - s.y) / k,
    w: r.width / k,
    h: r.height / k,
  };
}
const near = (a: number, b: number, tol = 2) =>
  expect(Math.abs(a - b), `${a} ≈ ${b}`).toBeLessThanOrEqual(tol);

async function resetBox(page: Page) {
  await page.locator('[data-layer-row="ly_lesson"]').click();
  await panel(page).getByText('Khung cắt (khung nội dung)').click();
  await panel(page).getByTestId('lesson-box-default').click();
}

test('1. Layer bài học mới: khung nội dung 140, 30, 1640 × 1020; Block gốc chừa dải menu Task', async ({
  page,
}) => {
  await createCourse(page, 'Bố cục mới');
  await page.getByRole('button', { name: 'Danh sách Layer mới' }).click();
  await page.getByRole('menuitem', { name: /Bài học/ }).click();
  expect((await lesson(page)).box).toEqual({ x: 140, y: 30, w: 1640, h: 1020 });
  await page.getByTestId('add-task').click();
  await page.getByRole('menuitem', { name: 'Tự do' }).click();
  const task = (await slide(page)).layers.find((l: any) => l.kind === 'task');
  expect(task.objects[0]).toMatchObject({ x: 140, y: 118, w: 1640, h: 932, locked: true });
});

test('2. Course cũ: khung giữ nguyên; "Đặt khung về mặc định" đổi khung và Block gốc trong một bước hoàn tác', async ({
  page,
}) => {
  await openSample(page);
  expect((await lesson(page)).box).toEqual({ x: 300, y: 150, w: 1320, h: 780 });
  await resetBox(page);
  expect((await lesson(page)).box).toEqual({ x: 140, y: 30, w: 1640, h: 1020 });
  const tk2 = (await slide(page)).layers.find((l: any) => l.id === 'tk2');
  expect(tk2.objects[0]).toMatchObject({ x: 140, y: 118, w: 1640, h: 932 });
  await page.getByRole('button', { name: 'Hoàn tác (Ctrl Z)' }).click();
  expect((await lesson(page)).box).toEqual({ x: 300, y: 150, w: 1320, h: 780 });
});

test('3. Khi dạy: hai cột thẳng mép trên, đúng lề; menu Task trong khung cách 20; ✕ cùng mép trên; không còn tên bài', async ({
  page,
}) => {
  await openSample(page);
  await resetBox(page);
  await page.getByRole('button', { name: 'Xem trước' }).click();
  await frame(page).getByText('Làm ngay Task 3').click();
  const f = frame(page);
  const shell = f.getByTestId('lesson-shell');
  await expect(shell).toBeVisible();
  const left = await logical(shell, f.getByRole('group', { name: 'Task thông tin' }));
  const right = await logical(shell, f.getByRole('group', { name: 'Task', exact: true }));
  const box = await logical(shell, f.getByTestId('lesson-frame'));
  const menu = await logical(shell, f.getByTestId('task-menu'));
  const close = await logical(shell, f.getByTestId('lesson-close'));
  near(left.x, 30);
  near(left.x + left.w, 110);
  near(right.x, 1810);
  near(right.x + right.w, 1890);
  near(left.y, right.y, 1);
  near(box.x, 140);
  near(box.y, 30);
  near(box.w, 1640);
  near(box.h, 1020);
  near(menu.x + menu.w, box.x + box.w - 20);
  near(menu.y, box.y + 20);
  near(close.y, menu.y, 1);
  near(close.x + close.w / 2, right.x + right.w / 2);
  await expect(f.getByTestId('lesson-title')).toHaveCount(0);
  await expect(f.getByTestId('task-name')).toHaveCount(0);
  // Nội dung của Task nằm dưới đáy menu Task.
  const root = await logical(shell, f.locator('[data-oid]').first());
  expect(root.y).toBeGreaterThanOrEqual(menu.y + menu.h - 1);
  // Focus bật: menu Task vẫn bấm được (nằm trong lỗ của lớp phủ).
  await f.getByTestId('lesson-focus').click();
  await expect(f.getByTestId('lesson-dim')).toBeVisible();
  await f.getByTestId('lesson-focus').click();
  await expect(f.getByTestId('lesson-dim')).toHaveCount(0);
});

test('4. Panel layer bài học không còn mục Bài (Tên bài, Nhãn bài)', async ({ page }) => {
  await openSample(page);
  await page.locator('[data-layer-row="ly_lesson"]').click();
  await expect(panel(page).getByLabel('Tên bài')).toHaveCount(0);
  await expect(panel(page).getByLabel('Nhãn bài')).toHaveCount(0);
  await expect(panel(page).getByText('Khung chung')).toBeVisible();
});

test('5. Layer phụ tạo trong Task: khung bằng khung bài học lúc tạo, không co theo về sau', async ({
  page,
}) => {
  await openSample(page);
  await page.locator('[data-layer-row="tk2"]').click();
  await panel(page).getByText('Layer phụ của Task').click();
  await panel(page)
    .getByRole('button', { name: /layer phụ/i })
    .first()
    .click();
  const subs = (await slide(page)).layers.filter((l: any) =>
    /^Layer phụ \d+ \(Words\)/.test(l.name),
  );
  expect(subs).toHaveLength(1);
  expect(subs[0].box).toEqual({ x: 300, y: 150, w: 1320, h: 780 });
  await resetBox(page);
  const again = (await slide(page)).layers.find((l: any) => l.id === subs[0].id);
  expect(again.box).toEqual({ x: 300, y: 150, w: 1320, h: 780 });
});

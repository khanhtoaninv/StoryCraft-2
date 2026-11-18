// Mốc 1 · Dữ liệu, lưu trữ, hoàn tác (KE-HOACH-DUNG.md).
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import {
  confirmIn,
  course,
  createCourse,
  dialog,
  importSample,
  objs,
  openSample,
  sampleCourse,
  saved,
  tool,
} from './helpers';

test.use({ viewport: { width: 1440, height: 900 } });

test('nạp course-mau.json hợp lệ và mở được', async ({ page }) => {
  await openSample(page);
  const c = await course(page);
  expect(c.id).toBe('c_demo');
  expect(c).toEqual(sampleCourse());
  // Course mẫu bản 4: 3 slide (bài 1, Card, bài 2); slide đầu có layer nền, bài học, 4 Task, 2 layer phụ.
  await expect(page.getByTestId('slide-row')).toHaveCount(3);
  await expect(page.getByTestId('layer-row')).toHaveCount(8);
});

test('sửa → hoàn tác → làm lại đúng', async ({ page }) => {
  await createCourse(page);
  const undo = page.getByRole('button', { name: 'Hoàn tác (Ctrl Z)' });
  const redo = page.getByRole('button', { name: 'Làm lại (Ctrl Y)' });
  await expect(undo).toBeDisabled();
  await tool(page, 'Text').click();
  expect(await objs(page)).toHaveLength(1);
  await undo.click();
  expect(await objs(page)).toHaveLength(0);
  await expect(redo).toBeEnabled();
  await redo.click();
  expect(await objs(page)).toHaveLength(1);
  await page.keyboard.press('Control+z');
  expect(await objs(page)).toHaveLength(0);
  await page.keyboard.press('Control+y');
  expect(await objs(page)).toHaveLength(1);
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+Shift+z');
  expect(await objs(page)).toHaveLength(1);
});

test('tải lại trang giữ nguyên dữ liệu và mở lại đúng course', async ({ page }) => {
  await createCourse(page, 'Giữ dữ liệu');
  await tool(page, 'Text').click();
  await tool(page, 'Nút').click();
  await saved(page);
  const before = await course(page);
  await page.reload();
  await expect(page.getByTestId('canvas')).toBeVisible();
  expect(await course(page)).toEqual(before);
  expect(await objs(page)).toHaveLength(2);
});

test('trạng thái lưu: Đang lưu → Đã lưu', async ({ page }) => {
  await createCourse(page);
  await tool(page, 'Text').click();
  await expect(page.getByTestId('save-status')).toHaveText('Đã lưu');
});

test('xuất rồi nhập lại giống hệt (so sâu)', async ({ page }) => {
  await importSample(page);
  const item = page.getByTestId('course-item').first();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    item.getByRole('button', { name: 'Xuất' }).click(),
  ]);
  const text = readFileSync(await download.path(), 'utf8');
  expect(JSON.parse(text)).toEqual(sampleCourse());

  await item.getByRole('button', { name: 'Xóa' }).click();
  await confirmIn(page, 'Xóa');
  await expect(page.getByTestId('course-item')).toHaveCount(0);
  await page
    .getByTestId('course-file')
    .setInputFiles({ name: 'xuat.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await expect(page.getByTestId('course-item')).toHaveCount(1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stored = await page.evaluate(() => (window as any).__sc.storage.load('c_demo'));
  expect(stored).toEqual(sampleCourse());
});

test('nhập tệp sai cấu trúc: báo lỗi, không làm hỏng course đang có', async ({ page }) => {
  await createCourse(page, 'Course A');
  await tool(page, 'Text').click();
  await saved(page);
  const before = await course(page);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  await expect(page.getByTestId('course-item')).toHaveCount(1);

  const bad = [
    { name: 'hong.json', text: '{ không phải json' },
    { name: 'thieu.json', text: JSON.stringify({ formatVersion: 1, id: 'x', title: 'thiếu' }) },
    { name: 'ban-la.json', text: JSON.stringify({ ...sampleCourse(), formatVersion: 99 }) },
    { name: 'sai-kieu.json', text: JSON.stringify({ ...sampleCourse(), scenes: 'sai' }) },
  ];
  for (const f of bad) {
    await page
      .getByTestId('course-file')
      .setInputFiles({ name: f.name, mimeType: 'application/json', buffer: Buffer.from(f.text) });
    await expect(page.locator('.ui-toast--error').last()).toContainText(
      `Không nhập được "${f.name}"`,
    );
  }
  await expect(page.getByTestId('course-item')).toHaveCount(1);
  await page.getByTestId('course-item').first().getByRole('button').first().click();
  await expect(page.getByTestId('canvas')).toBeVisible();
  expect(await course(page)).toEqual(before);
});

test('nhập trùng id thành bản sao, không ghi đè', async ({ page }) => {
  await importSample(page);
  await page.getByTestId('course-file').setInputFiles('docs/vi-du/course-mau.json');
  await expect(page.getByTestId('course-item')).toHaveCount(2);
  await expect(page.locator('.ui-toast').last()).toContainText('bản sao');
});

test('danh sách course: tạo, nhân bản, đổi tên, xóa có hỏi', async ({ page }) => {
  await createCourse(page, 'Bài một');
  await saved(page);
  await page.getByRole('button', { name: 'Về danh sách course' }).click();
  const items = page.getByTestId('course-item');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('Bài một');

  await items.first().getByRole('button', { name: 'Nhân bản' }).click();
  await expect(items).toHaveCount(2);
  await expect(page.getByText('Bài một (bản sao)')).toBeVisible();

  const copy = items.filter({ hasText: 'Bài một (bản sao)' });
  await copy.getByRole('button', { name: 'Đổi tên' }).click();
  await dialog(page).getByLabel('Tên course').fill('Bài hai');
  await confirmIn(page, 'Lưu');
  await expect(items.filter({ hasText: 'Bài hai' })).toHaveCount(1);

  const two = items.filter({ hasText: 'Bài hai' });
  await two.getByRole('button', { name: 'Xóa' }).click();
  await expect(dialog(page)).toContainText('Xóa course "Bài hai"?');
  await confirmIn(page, 'Thôi');
  await expect(items).toHaveCount(2);
  await two.getByRole('button', { name: 'Xóa' }).click();
  await confirmIn(page, 'Xóa');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('Bài một');
});

test('tạo course theo tỉ lệ khung đã chọn', async ({ page }) => {
  await createCourse(page, 'Dọc', { ratio: '9:16' });
  expect((await course(page)).frame).toEqual({ ratio: '9:16', w: 1080, h: 1920 });
});

test('đổi tên course tại chỗ ở thanh trên', async ({ page }) => {
  await createCourse(page, 'Tên cũ');
  await page.getByTestId('topbar').getByText('Tên cũ').dblclick();
  await page.getByTestId('topbar').getByLabel('Tên').fill('Tên mới');
  await page.keyboard.press('Enter');
  expect((await course(page)).title).toBe('Tên mới');
});

test('nhập course bản định dạng 1: tự chuyển lên bản hiện tại, nội dung giữ nguyên', async ({
  page,
}) => {
  const v1 = { ...sampleCourse(), formatVersion: 1 };
  await page.goto('/');
  await page.getByTestId('course-file').setInputFiles({
    name: 'ban-1.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(v1)),
  });
  await expect(page.getByTestId('course-item')).toHaveCount(1);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const stored = await page.evaluate(() => (window as any).__sc.storage.load('c_demo'));
  expect(stored.formatVersion).toBe(9);
  expect(stored).toEqual(sampleCourse());
});

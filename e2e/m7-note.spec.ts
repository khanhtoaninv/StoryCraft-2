// Mốc 7 · đợt 7.5 · Lesson plan và Take note (DE-XUAT-KE-HOACH-MOC-7.md mục 8, SPEC §6.12):
// soạn Lesson plan ở Panel (thuộc course, hoàn tác được), chỉ đọc khi dạy; Take note soạn ở Panel và
// ngay trong khung khi dạy, lưu ở kho riêng theo tài khoản, không vào course / tệp xuất / bản sao;
// trình duyệt chặn lưu thì báo.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { course, openSample, slide, state } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any -- cửa kiểm tự động không có kiểu ở phía kiểm */

test.use({ viewport: { width: 1600, height: 900 } });

const panel = (page: Page) => page.getByTestId('panel');
const layers = (page: Page) => page.getByTestId('sb-layers');
const frame = (page: Page) => page.getByTestId('play-frame');
const pobj = (page: Page, id: string) => frame(page).locator(`[data-oid="${id}"]`);
const planEd = (page: Page) => panel(page).getByTestId('plan-editor');
const noteEd = (page: Page) => panel(page).getByTestId('takenote-editor');
const blocks = (root: Locator) => root.locator('[data-block]');
const plan = async (page: Page): Promise<string> =>
  (await slide(page)).layers.find((l: any) => l.id === 'ly_lesson').lesson.plan ?? '';
/** Take note đang lưu trong kho của một tài khoản. */
const stored = (page: Page, account = 'local', lessonId = 'ly_lesson'): Promise<string> =>
  page.evaluate(
    ([account, lessonId]) => {
      const { notes, store } = (window as any).__sc;
      return notes.storage.load({ account, courseId: store.getState().course.id, lessonId });
    },
    [account, lessonId],
  );
/** Mở trình soạn một Task thông tin từ dòng ở cây layer. */
async function openInfo(page: Page, which: 'Lesson plan' | 'Take note') {
  await layers(page).getByTestId('info-row').filter({ hasText: which }).click();
}
/** Gõ vào khối cuối của trình soạn rồi rời khối (lưu). */
async function typeLast(root: Locator, text: string) {
  const last = blocks(root).last();
  await last.click();
  await last.page().keyboard.press('End');
  await last.page().keyboard.type(text);
  await last.page().evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
}
async function preview(page: Page) {
  await page.getByTestId('preview-btn').click();
  await expect(page.getByTestId('player')).toBeVisible();
}

test('1. Lesson plan soạn ở Panel: lưu vào course, hoàn tác được; khi dạy chỉ đọc', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Lesson plan');
  expect((await state(page)).layerId).toBe('ly_lesson');
  await expect(planEd(page)).toBeVisible();
  await expect(planEd(page)).toContainText('Mục tiêu');
  const before = await plan(page);
  await typeLast(planEd(page), ' KE-HOACH-MOI');
  expect(await plan(page)).toContain('KE-HOACH-MOI');
  // Đổi kiểu khối đang gõ thành Tiêu đề 2.
  await blocks(planEd(page)).last().click();
  await planEd(page).getByLabel('Kiểu khối').selectOption('h2');
  expect(await plan(page)).toMatch(/<h2>[\s\S]*KE-HOACH-MOI<\/h2>$/);
  // Hoàn tác hai bước về nội dung cũ.
  await page.evaluate(() => {
    const { store } = (window as any).__sc;
    store.undo();
    store.undo();
  });
  expect(await plan(page)).toBe(before);
  await page.evaluate(() => (window as any).__sc.store.redo());
  expect(await plan(page)).toContain('KE-HOACH-MOI');

  // Khi dạy: Lesson plan hiện trong khung, có nội dung mới, không sửa được.
  await preview(page);
  await pobj(page, 'o_start').click();
  await frame(page).getByTestId('lesson-plan').click();
  const info = frame(page).getByTestId('lesson-info');
  await expect(info).toContainText('KE-HOACH-MOI');
  await expect(info.locator('[contenteditable="true"], textarea, input, select')).toHaveCount(0);
});

test('2. Take note ở Panel: viết, tải lại trang vẫn còn; không nằm trong course', async ({
  page,
}) => {
  await openSample(page);
  await openInfo(page, 'Take note');
  await expect(noteEd(page)).toBeVisible();
  await expect(blocks(noteEd(page))).toHaveCount(1);
  // Take note chỉ có chữ: không có nút chèn tệp.
  await expect(noteEd(page).getByTestId('note-add-image')).toHaveCount(0);
  await typeLast(noteEd(page), 'GHI-CHU-CUA-TOI');
  await expect(noteEd(page).getByTestId('takenote-status')).toHaveAttribute('data-status', 'saved');
  await expect(noteEd(page).getByTestId('takenote-status')).toContainText('Đã lưu');
  expect(await stored(page)).toContain('GHI-CHU-CUA-TOI');
  // Không phải dữ liệu course: không tạo bước hoàn tác, không có trong course đang mở và course đã lưu.
  expect(JSON.stringify(await course(page))).not.toContain('GHI-CHU-CUA-TOI');
  const id = (await course(page)).id;
  await page.evaluate(() => (window as any).__sc.store.flush());
  const saved = await page.evaluate((i) => (window as any).__sc.storage.load(i), id);
  expect(JSON.stringify(saved)).not.toContain('GHI-CHU-CUA-TOI');

  await page.reload();
  await expect(page.getByTestId('canvas')).toBeVisible();
  await openInfo(page, 'Take note');
  await expect(noteEd(page)).toContainText('GHI-CHU-CUA-TOI');
  // Bài học khác của course có Take note riêng (slide 3, bài 2).
  expect(await stored(page, 'local', 'ly_khac')).toBe('');
});

test('3. Gõ chưa rời khối cũng được ghi tạm (không mất khi tải lại)', async ({ page }) => {
  await openSample(page);
  await openInfo(page, 'Take note');
  const last = blocks(noteEd(page)).last();
  await last.click();
  await page.keyboard.type('DANG-GO-DO');
  await expect.poll(() => stored(page)).toContain('DANG-GO-DO');
  await page.reload();
  await expect(page.getByTestId('canvas')).toBeVisible();
  await openInfo(page, 'Take note');
  await expect(noteEd(page)).toContainText('DANG-GO-DO');
});

test('4. Hai tài khoản không lẫn Take note của nhau', async ({ page }) => {
  await openSample(page);
  await openInfo(page, 'Take note');
  await typeLast(noteEd(page), 'CUA-GV-1');
  await expect.poll(() => stored(page)).toContain('CUA-GV-1');
  // Đổi tài khoản (cửa kiểm tự động), mở lại Panel của bài học.
  await page.evaluate(() => ((window as any).__sc.notes.account = 'gv2'));
  await openInfo(page, 'Lesson plan');
  await openInfo(page, 'Take note');
  await expect(noteEd(page)).not.toContainText('CUA-GV-1');
  await typeLast(noteEd(page), 'CUA-GV-2');
  await expect.poll(() => stored(page, 'gv2')).toContain('CUA-GV-2');
  expect(await stored(page, 'gv2')).not.toContain('CUA-GV-1');
  expect(await stored(page, 'local')).not.toContain('CUA-GV-2');
  // Về tài khoản đầu: ghi chú cũ còn nguyên.
  await page.evaluate(() => ((window as any).__sc.notes.account = 'local'));
  await openInfo(page, 'Lesson plan');
  await openInfo(page, 'Take note');
  await expect(noteEd(page)).toContainText('CUA-GV-1');
  await expect(noteEd(page)).not.toContainText('CUA-GV-2');
});

test('5. Xuất course không chứa Take note; nhân bản course không mang theo', async ({ page }) => {
  await openSample(page);
  await openInfo(page, 'Take note');
  await typeLast(noteEd(page), 'KHONG-DI-THEO');
  await expect.poll(() => stored(page)).toContain('KHONG-DI-THEO');
  const srcId = (await course(page)).id;
  await page.evaluate(() => (window as any).__sc.store.flush());
  await page.goto('/');
  const item = page.getByTestId('course-item').first();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    item.getByRole('button', { name: 'Xuất' }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const c of stream) chunks.push(c as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  expect(text).toContain('"formatVersion"');
  expect(text).not.toContain('KHONG-DI-THEO');

  // Nhân bản: bản sao có id mới, Take note của nó rỗng.
  await item.getByRole('button', { name: 'Nhân bản' }).click();
  await expect(page.getByTestId('course-item')).toHaveCount(2);
  const ids: string[] = await page.evaluate(async () =>
    (await (window as any).__sc.storage.list()).map((m: any) => m.id),
  );
  const copyId = ids.find((i) => i !== srcId)!;
  expect(copyId).toBeTruthy();
  const read = (courseId: string) =>
    page.evaluate(
      (courseId) =>
        (window as any).__sc.notes.storage.load({
          account: 'local',
          courseId,
          lessonId: 'ly_lesson',
        }),
      courseId,
    );
  expect(await read(copyId)).toBe('');
  expect(await read(srcId)).toContain('KHONG-DI-THEO');
});

test('6. Khi dạy: Take note soạn ngay trong khung, phím gõ không chuyển slide; về Panel thấy nội dung', async ({
  page,
}) => {
  await openSample(page);
  await preview(page);
  await pobj(page, 'o_start').click();
  const btn = frame(page).getByTestId('lesson-note');
  await expect(btn).toBeEnabled();
  await btn.click();
  const info = frame(page).getByTestId('lesson-info');
  await expect(info).toHaveAttribute('data-info', 'note');
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  // Phủ kín khung nội dung.
  const [a, b] = [
    (await info.boundingBox())!,
    (await frame(page).getByTestId('lesson-frame').boundingBox())!,
  ];
  for (const k of ['x', 'y', 'width', 'height'] as const)
    expect(Math.abs(a[k] - b[k])).toBeLessThan(2);
  const slideBefore = await page.getByTestId('player').getAttribute('data-slide');
  const last = blocks(info).last();
  await last.click();
  // Dấu cách và mũi tên là phím chuyển slide khi không gõ: ở đây phải vào chữ.
  await page.keyboard.type('GHI KHI DAY');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await last.page().evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  await expect(info.getByTestId('takenote-status')).toHaveAttribute('data-status', 'saved');
  expect(await page.getByTestId('player').getAttribute('data-slide')).toBe(slideBefore);
  expect(await stored(page)).toContain('GHI KHI DAY');
  // Mở Take note không rời Task: Task 1 vẫn là Task hiện hành.
  const cur = await page.evaluate(() => (window as any).__scPlay.rt.run.cur);
  expect(cur).toEqual({ ly_lesson: 'tk1' });
  // Rời rồi mở lại: nội dung còn.
  await btn.click();
  await expect(info).toHaveCount(0);
  await btn.click();
  await expect(info).toContainText('GHI KHI DAY');
  // Thoát xem trước, mở Panel: cùng một ghi chú.
  await frame(page).getByTestId('lesson-num').first().click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('player')).toHaveCount(0);
  await openInfo(page, 'Take note');
  await expect(noteEd(page)).toContainText('GHI KHI DAY');
  expect(JSON.stringify(await course(page))).not.toContain('GHI KHI DAY');
});

test('7. Trình duyệt chặn lưu: báo rõ ghi chú sẽ mất khi tải lại (Panel và khi dạy)', async ({
  page,
}) => {
  await openSample(page);
  // Giả lập kho bị chặn: mọi lần lưu đều lỗi.
  await page.evaluate(() => {
    const { notes } = (window as any).__sc;
    notes.storage = {
      persistent: true,
      load: () => Promise.resolve(''),
      save: () => Promise.reject(new Error('blocked')),
    };
  });
  await openInfo(page, 'Take note');
  await typeLast(noteEd(page), 'se mat');
  const status = noteEd(page).getByTestId('takenote-status');
  await expect(status).toHaveAttribute('data-status', 'error');
  await expect(status).toContainText('sẽ mất khi tải lại');
  // Chữ vừa gõ vẫn còn trên màn (chỉ không lưu được).
  await expect(noteEd(page)).toContainText('se mat');

  await preview(page);
  await pobj(page, 'o_start').click();
  await frame(page).getByTestId('lesson-note').click();
  const info = frame(page).getByTestId('lesson-info');
  await typeLast(info, 'cung mat');
  await expect(info.getByTestId('takenote-status')).toHaveAttribute('data-status', 'error');
  await expect(info.getByTestId('takenote-status')).toContainText('sẽ mất khi tải lại');

  // Kho chỉ giữ trong bộ nhớ (không có IndexedDB): báo ngay từ đầu, trước khi gõ.
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('player')).toHaveCount(0);
  await page.evaluate(() => {
    const { notes } = (window as any).__sc;
    notes.storage = {
      persistent: false,
      load: () => Promise.resolve(''),
      save: () => Promise.resolve(),
    };
  });
  await openInfo(page, 'Lesson plan');
  await openInfo(page, 'Take note');
  await expect(status).toContainText('sẽ mất khi tải lại');
  await expect(status).toHaveAttribute('data-error', '1');
});
